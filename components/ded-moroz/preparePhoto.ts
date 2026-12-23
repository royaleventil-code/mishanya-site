import { preparedPhotoLimit } from "@/shared/ded-moroz";
import { hasBlankPhotoEdge, incompletePhotoMessage, unreadablePhotoMessage } from "@/shared/ded-moroz-photo";
import type { Photo } from "./draft";

async function loadImage(blob: Blob) {
  const url = URL.createObjectURL(blob);
  const image = new Image();
  try {
    image.src = url;
    await image.decode();
    return image;
  } finally { URL.revokeObjectURL(url); }
}

// Validate the actual compressed file that will be previewed, cached and sent.
export async function checkPreparedPhoto(photo: Photo) {
  const image = await loadImage(photo.blob);
  if (image.naturalWidth !== photo.width || image.naturalHeight !== photo.height) throw new Error(unreadablePhotoMessage);
  const sample = document.createElement("canvas");
  sample.width = sample.height = 64;
  const ctx = sample.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error(unreadablePhotoMessage);
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, 64, 64);
  ctx.drawImage(image, 0, 0, 64, 64);
  if (hasBlankPhotoEdge(ctx.getImageData(0, 0, 64, 64).data, 64, 64, 4)) throw new Error(incompletePhotoMessage);
}

async function renderPhoto(source: ImageBitmap | HTMLImageElement, longSide = 2560): Promise<Photo> {
  const w = source instanceof HTMLImageElement ? source.naturalWidth : source.width;
  const h = source instanceof HTMLImageElement ? source.naturalHeight : source.height;
  if (!w || !h) throw new Error(unreadablePhotoMessage);
  // Fit the entire frame, including panoramas. Never enlarge a small original.
  const scale = Math.min(1, longSide / Math.max(w, h));
  const width = Math.max(1, Math.round(w * scale)), height = Math.max(1, Math.round(h * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  try {
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error(unreadablePhotoMessage);
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, width, height);
    if (source instanceof HTMLImageElement) {
      // On a retry, draw in strips rather than asking the mobile renderer to
      // scale the whole camera image in a single operation.
      for (let y = 0; y < height; y += 256) {
        const rows = Math.min(256, height - y);
        ctx.drawImage(source, 0, y * h / height, w, rows * h / height, 0, y, width, rows);
      }
    } else ctx.drawImage(source, 0, 0, width, height);
    for (const quality of [0.9, 0.8, 0.67, 0.55]) {
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/jpeg", quality));
      if (blob?.size && blob.size <= preparedPhotoLimit) return { blob, width, height };
    }
    // A noisy frame may still exceed the storage budget at lower JPEG quality.
    // Redraw from the original rather than asking the customer to resize it.
    if (Math.max(width, height) <= 1) throw new Error(unreadablePhotoMessage);
  } finally { canvas.width = canvas.height = 0; }
  return renderPhoto(source, Math.floor(Math.max(width, height) * 0.75));
}

// Only fetch an extra decoder if this browser cannot open the original itself.
// Inspect the contents because gallery pickers can omit extensions and MIME types.
async function decodeCameraFile(blob: Blob): Promise<ImageBitmap> {
  const header = new Uint8Array(await blob.slice(0, 12).arrayBuffer());
  if (String.fromCharCode(...header.subarray(4, 8)) === "ftyp") {
    const { heicTo } = await import("heic-to/csp");
    return heicTo({ blob, type: "bitmap" });
  }
  if ((header[0] === 73 && header[1] === 73 && header[2] === 42 && header[3] === 0) ||
      (header[0] === 77 && header[1] === 77 && header[2] === 0 && header[3] === 42)) {
    const tiff = await import("utif");
    const bytes = await blob.arrayBuffer();
    const [frame] = tiff.decode(bytes);
    tiff.decodeImage(bytes, frame);
    const rgba = new Uint8ClampedArray(tiff.toRGBA8(frame));
    return createImageBitmap(new ImageData(rgba, frame.width, frame.height));
  }
  throw new Error(unreadablePhotoMessage);
}

async function renderBitmap(bitmap: ImageBitmap) {
  try { return await renderPhoto(bitmap); }
  finally { bitmap.close(); }
}

async function prepare(file: File) {
  if (!file.size) throw new Error(unreadablePhotoMessage);
  // Read cloud-backed files to completion without copying the whole file into a JS array.
  const blob = await new Response(file).blob().catch(() => { throw new Error(unreadablePhotoMessage); });
  if (blob.size !== file.size) throw new Error(incompletePhotoMessage);
  if (typeof createImageBitmap === "function") {
    try {
      const photo = await renderBitmap(await createImageBitmap(blob));
      await checkPreparedPhoto(photo);
      return photo;
    } catch { /* Retry with an independent decoder and a fresh canvas. */ }
  }
  const image = await loadImage(blob).catch(() => null);
  const photo = image ? await renderPhoto(image) : await renderBitmap(
    await decodeCameraFile(blob).catch(() => { throw new Error(unreadablePhotoMessage); }),
  );
  await checkPreparedPhoto(photo);
  return photo;
}

// Keep at most one camera image and its full-size canvas in memory.
let pending = Promise.resolve();
export function preparePhoto(file: File) {
  const job = pending.then(() => prepare(file));
  pending = job.then(() => {}, () => {});
  return job;
}
