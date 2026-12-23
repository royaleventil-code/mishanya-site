import { photoIssue, photoLimit, preparedPhotoLimit, type PhotoSlotInfo } from "@/shared/ded-moroz";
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

async function renderPhoto(source: ImageBitmap | HTMLImageElement, slot: PhotoSlotInfo, replacing: boolean): Promise<Photo> {
  const w = source.width, h = source.height;
  const issue = photoIssue(w, h, slot.kind, replacing);
  if (issue) throw new RangeError(issue);
  const scale = Math.min(1, Math.max(2560 / Math.max(w, h), 800 / Math.min(w, h)));
  const width = Math.round(w * scale), height = Math.round(h * scale);
  if (width * height > 8_000_000) throw new RangeError("Выберите фото с менее вытянутыми пропорциями.");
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
    throw new Error(unreadablePhotoMessage);
  } finally { canvas.width = canvas.height = 0; }
}

async function prepare(file: File, slot: PhotoSlotInfo, replacing: boolean, local: boolean) {
  if (!file.size || file.size > photoLimit) throw new Error("Выберите фото размером до 15 МБ.");
  // Snapshot the entire file before drawing, including files picked from cloud storage.
  const bytes = await file.arrayBuffer().catch(() => { throw new Error(unreadablePhotoMessage); });
  if (bytes.byteLength !== file.size) throw new Error(incompletePhotoMessage);
  const blob = new Blob([bytes], { type: file.type });
  if (typeof createImageBitmap === "function") {
    let bitmap: ImageBitmap | undefined;
    try {
      bitmap = await createImageBitmap(blob);
      const photo = await renderPhoto(bitmap, slot, replacing);
      bitmap.close();
      bitmap = undefined;
      await checkPreparedPhoto(photo);
      return photo;
    } catch (error) {
      if (error instanceof RangeError) throw error;
      // Retry with a different decoder and a fresh canvas.
    } finally { bitmap?.close(); }
  }
  let source: HTMLImageElement;
  try { source = await loadImage(blob); }
  catch {
    if (!local) throw new Error("Браузер не смог открыть снимок. Выберите JPG или PNG.");
    const res = await fetch("/api/ded-moroz/decode", { method: "POST", body: blob });
    if (!res.ok) throw new Error((await res.json().catch(() => null))?.error || unreadablePhotoMessage);
    source = await loadImage(await res.blob());
  }
  const photo = await renderPhoto(source, slot, replacing);
  await checkPreparedPhoto(photo);
  return photo;
}

// Keep at most one camera image and its full-size canvas in memory.
let pending = Promise.resolve();
export function preparePhoto(file: File, slot: PhotoSlotInfo, replacing: boolean, local: boolean) {
  const job = pending.then(() => prepare(file, slot, replacing, local));
  pending = job.then(() => {}, () => {});
  return job;
}
