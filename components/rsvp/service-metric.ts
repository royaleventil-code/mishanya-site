type ServiceAction =
  | "invitation_share" | "organizer_contact" | "invitation_save"
  | "catalog_shown_ru" | "catalog_shown_he" | "catalog_open_ru" | "catalog_open_he";

// No third-party tag runs in the private document. No href, invitation ID,
// referrer path, text or user identifier is passed to the counter.
export function recordServiceAction(action: ServiceAction) {
  void fetch("/api/rsvp-metric", {
    method: "POST",
    headers: { "X-RSVP-Action": action },
    credentials: "omit",
    referrerPolicy: "origin",
    keepalive: true,
  }).catch(() => { /* The WhatsApp link works even when tracking is blocked. */ });
}
