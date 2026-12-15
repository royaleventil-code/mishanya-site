const ACTIONS = new Set([
  "invitation_share", "organizer_contact", "invitation_save",
  "catalog_shown_ru", "catalog_shown_he", "catalog_open_ru", "catalog_open_he",
]);
const israelDay = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Jerusalem", year: "numeric", month: "2-digit", day: "2-digit",
});

function empty(status) {
  return new Response(null, { status, headers: { "Cache-Control": "no-store" } });
}

export async function onRequest({ request, env }) {
  // HEAD is a read-only deployment check. Never expose totals publicly.
  if (request.method === "HEAD") {
    try {
      await env.GIFT_DB.prepare("SELECT local_day, action, clicks FROM rsvp_service_counts LIMIT 0").all();
      return empty(204);
    } catch {
      return empty(503);
    }
  }
  if (request.method !== "POST") return empty(405);
  const url = new URL(request.url);
  if (request.headers.get("Origin") !== url.origin) return empty(403);
  const action = request.headers.get("X-RSVP-Action");
  if (url.search || !ACTIONS.has(action) || request.headers.has("Transfer-Encoding") ||
      Number(request.headers.get("Content-Length")) > 0 ||
      (request.body && request.headers.get("Content-Length") !== "0")) return empty(400);
  try {
    await env.GIFT_DB.prepare(
      `INSERT INTO rsvp_service_counts (local_day, action, clicks) VALUES (?, ?, 1)
       ON CONFLICT (local_day, action) DO UPDATE SET clicks = clicks + 1`,
    ).bind(israelDay.format(new Date()), action).run();
    return empty(204);
  } catch {
    return empty(503);
  }
}
