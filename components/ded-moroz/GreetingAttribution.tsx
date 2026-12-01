"use client";

import { useEffect } from "react";
import { orderAttributionFields, readOrderAttribution } from "@/shared/ded-moroz-attribution";

const storageKey = "dm-order-attribution";

export function appendGreetingAttribution(form: FormData) {
  try {
    const saved = new URLSearchParams(localStorage.getItem(storageKey) ?? "");
    const attribution = readOrderAttribution(field => saved.get(field));
    for (const field of orderAttributionFields) {
      const value = attribution?.[field];
      if (value) form.set(field, value);
    }
  } catch { /* Browser storage may be unavailable. */ }
}

export function GreetingAttribution({ redirectTo }: { redirectTo?: string }) {
  useEffect(() => {
    const { search, hash } = window.location;
    const params = new URLSearchParams(search);
    const attribution = readOrderAttribution(field => params.get(field));
    if (attribution) {
      try {
        // Keep each tagged visit together, including when it has only some of the fields.
        localStorage.setItem(storageKey, new URLSearchParams(attribution).toString());
      } catch { /* Browser storage may be unavailable. */ }
    }
    if (redirectTo) window.location.replace(redirectTo + search + hash);
  }, [redirectTo]);
  return null;
}
