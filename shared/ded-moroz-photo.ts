export const incompletePhotoMessage = "Фотография загрузилась не полностью. Сохраните её на устройстве и выберите снова или пришлите в WhatsApp.";
export const unreadablePhotoMessage = "Не удалось прочитать фотографию. Выберите другой снимок.";

// A failed mobile draw can leave a thin strip of the photo on a fully white
// canvas. Look for one continuous empty edge, not average brightness: a
// portrait on a white background can have lots of white around the subject.
export function hasBlankPhotoEdge(
  data: Uint8Array | Uint8ClampedArray, width: number, height: number, channels: 3 | 4,
) {
  const side = 64;
  const rows = new Uint8Array(side), columns = new Uint8Array(side);
  for (let y = 0; y < side; y++) {
    const row = Math.floor((y + 0.5) * height / side) * width;
    for (let x = 0; x < side; x++) {
      const i = (row + Math.floor((x + 0.5) * width / side)) * channels;
      if (data[i] >= 250 && data[i + 1] >= 250 && data[i + 2] >= 250) continue;
      rows[y]++;
      columns[x]++;
    }
  }
  const hasMargin = (line: Uint8Array) => {
    const depth = Math.ceil(side * 0.6);
    return line.subarray(0, depth).every(n => n <= 1) || line.subarray(-depth).every(n => n <= 1);
  };
  return hasMargin(rows) || hasMargin(columns);
}
