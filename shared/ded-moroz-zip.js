const crcTable = Uint32Array.from({ length: 256 }, (_, index) => {
  let value = index;
  for (let bit = 0; bit < 8; bit++) value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0);
  return value;
});

export function byteStream(iterator) {
  return new ReadableStream({
    async pull(controller) {
      const { value, done } = await iterator.next();
      if (done) controller.close();
      else controller.enqueue(value);
    },
    cancel() { return iterator.return(); },
  });
}

// ZIP "store" with data descriptors. Stream original files one part at a time,
// keeping only the central directory in memory.
async function* archiveChunks(entries) {
  const directory = [];
  const encoder = new TextEncoder();
  let offset = 0, directorySize = 0;
  for (const [name, source] of entries) {
    const filename = encoder.encode(name);
    const entry = new Uint8Array(30);
    const central = new Uint8Array(46);
    const header = new DataView(entry.buffer);
    const index = new DataView(central.buffer);
    header.setUint32(0, 0x04034b50, true);
    header.setUint16(4, 20, true);
    header.setUint16(6, 8, true);
    header.setUint16(26, filename.length, true);
    index.setUint32(0, 0x02014b50, true);
    index.setUint16(4, 20, true);
    central.set(entry.subarray(4), 6);
    index.setUint32(42, offset, true);
    yield entry;
    yield filename;
    let crc = 0xffffffff, size = 0;
    for await (const bytes of source instanceof Uint8Array ? [source] : source) {
      size += bytes.length;
      for (let i = 0; i < bytes.length; i++) crc = (crc >>> 8) ^ crcTable[(crc ^ bytes[i]) & 255];
      yield bytes;
    }
    const descriptor = new Uint8Array(16);
    const data = new DataView(descriptor.buffer);
    data.setUint32(0, 0x08074b50, true);
    data.setUint32(4, crc ^ 0xffffffff, true);
    data.setUint32(8, size, true);
    data.setUint32(12, size, true);
    central.set(descriptor.subarray(4), 16);
    yield descriptor;
    directory.push(central, filename);
    offset += entry.length + filename.length + size + descriptor.length;
    directorySize += central.length + filename.length;
  }
  const end = new Uint8Array(22);
  const footer = new DataView(end.buffer);
  footer.setUint32(0, 0x06054b50, true);
  footer.setUint16(8, entries.length, true);
  footer.setUint16(10, entries.length, true);
  footer.setUint32(12, directorySize, true);
  footer.setUint32(16, offset, true);
  yield* directory;
  yield end;
}

export function orderZip(entries) {
  return byteStream(archiveChunks(entries));
}
