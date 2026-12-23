// Each part, including its encryption overhead, fits in one D1 row.
export const originalPartBytes = 1024 * 1024;

// Never use a client-supplied path or executable extension for an attachment.
// The browser may decode an uncommon camera format that we cannot identify.
export function photoExtension(bytes) {
  const header = String.fromCharCode(...bytes.subarray(0, 96));
  if (header.startsWith("\xff\xd8\xff")) return "jpg";
  if (header.startsWith("\x89PNG\r\n\x1a\n")) return "png";
  if (header.startsWith("RIFF") && header.startsWith("WEBP", 8)) return "webp";
  if (header.startsWith("GIF8")) return "gif";
  if (header.startsWith("ftyp", 4)) {
    if (/avif|avis/.test(header)) return "avif";
    if (/heic|heix|hevc|hevx/.test(header)) return "heic";
    if (/mif1|msf1|heim|heis/.test(header)) return "heif";
    if (header.startsWith("crx ", 8)) return "cr3";
  }
  if (header.startsWith("II*\0") || header.startsWith("MM\0*")) return header.startsWith("CR\x02", 8) ? "cr2" : "tiff";
  if (header.startsWith("BM")) return "bmp";
  if (header.startsWith("\xff\x0a") || header.startsWith("JXL ", 4)) return "jxl";
  if (header.startsWith("jP  ", 4)) return "jp2";
  if (header.startsWith("\0\0\x01\0")) return "ico";
  return "image";
}

export function originalFilename(order, file) {
  const ext = order.originals?.[file]?.ext;
  return ext && /^[a-z0-9]+$/.test(ext) ? file.replace(/\.jpg$/, "." + ext) : file;
}

// Keep stable slot IDs inside the application. Export paths that actually exist in the ZIP.
export function archiveMetadata(order) {
  const copy = { ...order };
  delete copy.originals;
  delete copy.attribution;
  const path = file => originalFilename(order, file);
  if ("family_photo" in copy) {
    copy.children = copy.children.map(child => ({ ...child, photos: child.photos.map(path) }));
    copy.family_photo = path(copy.family_photo);
  } else {
    copy.photos = Object.fromEntries(Object.entries(copy.photos).map(([role, file]) => [role, path(file)]));
  }
  return copy;
}
