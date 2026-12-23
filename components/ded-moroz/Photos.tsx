"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Check, ImagePlus, Replace } from "lucide-react";
import { orderCabinetPath, type PhotoSlotInfo } from "@/shared/ded-moroz";
import { preparePhoto } from "./preparePhoto";
import type { Photo } from "./draft";

export async function apiIssue(response: Response) {
  if (response.status === 401 && response.url.startsWith(window.location.origin + orderCabinetPath)) window.location.reload();
  const json = await response.json().catch(() => null);
  return json?.error || "Сервис заказов временно недоступен. Попробуйте ещё раз.";
}
export function isLocalPreview() {
  return ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);
}
export function PhotoSlot({ slot, value, existingUrl, error, onChange, onBusy }: {
  slot: PhotoSlotInfo; value?: Photo; existingUrl?: string; error?: string; onChange: (p: Photo) => void; onBusy: (delta: number) => void;
}) {
  const input = useRef<HTMLInputElement>(null), preview = useRef<HTMLImageElement>(null);
  const [issue, setIssue] = useState(""), [busy, setBusy] = useState(false);
  const hasPhoto = !!(value || existingUrl);
  useEffect(() => {
    if (!value) return;
    const image = URL.createObjectURL(value.blob);
    if (preview.current) preview.current.src = image;
    return () => URL.revokeObjectURL(image);
  }, [value]);
  async function select(file?: File) {
    if (!file) return;
    setBusy(true); onBusy(1); setIssue("");
    try { onChange(await preparePhoto(file, slot, !!existingUrl, isLocalPreview())); }
    catch (e) {
      const reason = e instanceof Error && !(e instanceof DOMException) ? e.message : "Не удалось открыть снимок.";
      setIssue(reason + (hasPhoto ? " Осталось прежнее фото." : ""));
    }
    finally { setBusy(false); onBusy(-1); if (input.current) input.current.value = ""; }
  }
  return <div className="dm-photo-slot" data-kind={slot.kind} data-issue={!!(issue || error)}>
    <h3 className="dm-slot-heading"><Camera size={17} aria-hidden />{slot.label} {hasPhoto && <Check size={18} aria-label="Добавлено" />}</h3>
    <p>{slot.hint}</p>
    {hasPhoto && <div className="dm-crop-space"><div className="dm-crop" style={{ aspectRatio: value ? value.width / value.height : undefined, maxHeight: 200 }}>
      {/* Existing photographs use the authenticated staff URL. New previews are local blobs. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={preview} alt={slot.label} src={value ? undefined : existingUrl} style={{ objectFit: "contain" }} />
    </div></div>}
    <input type="file" ref={input} aria-label={slot.label} accept=".jpg,.jpeg,.png,.heic,.heif,image/jpeg,image/png,image/heic,image/heif" hidden onChange={e => void select(e.target.files?.[0])} />
    <button type="button" id={"photo-" + slot.file} className="dm-upload" disabled={busy} aria-label={(hasPhoto ? "Заменить фото · " : "Выбрать фото · ") + slot.label} onClick={() => input.current?.click()}>
      {hasPhoto ? <Replace size={16} aria-hidden /> : <ImagePlus size={16} aria-hidden />}{busy ? "Готовим фото…" : hasPhoto ? "Заменить фото" : "Выбрать фото"}
    </button>
    {(issue || error) && <span role="alert" className="dm-error">{issue || error}</span>}
  </div>;
}
