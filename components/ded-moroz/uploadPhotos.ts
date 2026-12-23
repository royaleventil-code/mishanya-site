import { originalPartBytes, photoExtension } from "../../shared/ded-moroz-originals.js";
import type { Order } from "@/shared/ded-moroz";
import type { Photos } from "./draft";

async function uploadPart(ticket: string, file: string, part: number, bytes: Blob) {
  const url = "/api/ded-moroz/photos?" + new URLSearchParams({ file, part: String(part) });
  for (let attempt = 0; ; attempt++) {
    try {
      const result = await fetch(url, { method: "POST", headers: { "X-Photo-Upload": ticket }, body: bytes });
      if (result.status < 500 || attempt === 2) return result;
    } catch (error) {
      if (attempt === 2) throw error;
    }
    await new Promise(resolve => setTimeout(resolve, 500 * (attempt + 1)));
  }
}

export async function submitPhotos(endpoint: string, method: "POST" | "PATCH", body: FormData,
  photos: Photos, names: string[], local: boolean) {
  if (!names.length) return fetch(endpoint, { method, body });
  if (local) {
    for (const file of names) {
      body.set(file, photos[file].original, file);
      body.set("preview:" + file, photos[file].preview, file);
    }
    return fetch(endpoint, { method, body });
  }

  const originals: NonNullable<Order["originals"]> = {};
  for (const file of names) {
    const { original } = photos[file];
    const ext = photoExtension(new Uint8Array(await original.slice(0, 96).arrayBuffer()));
    originals[file] = { ext, size: original.size };
  }
  body.set("originals", JSON.stringify(originals));
  const start = method === "PATCH" ? endpoint.replace(/\/edit$/, "/upload") : endpoint + "?upload=begin";
  const response = await fetch(start, { method, body });
  // A retry of an already submitted order returns its existing receipt.
  if (response.status !== 202) return response;
  const { ticket } = await response.json();
  if (!ticket) throw new Error("Не удалось начать загрузку фотографий. Попробуйте ещё раз.");
  for (const file of names) {
    const { original, preview } = photos[file];
    for (let offset = 0; offset < original.size; offset += originalPartBytes) {
      const result = await uploadPart(ticket, file, offset / originalPartBytes, original.slice(offset, offset + originalPartBytes));
      if (!result.ok) return result;
    }
    body.set(file, preview, file);
  }
  body.set("ticket", ticket);
  return fetch(endpoint, { method, body });
}
