import { getProgramCover } from "../lib/filtering.ts";
import { getLocalizedProgramById } from "../lib/localized-data.ts";

const catalogPath = /^\/(?:(ru|he)\/)?(?:(boy|girl)\/([1-9]|10)|all)\/?$/;

export async function onRequestGet({ request, next }) {
  // The browser hydrates the catalog's original Next.js metadata.
  if (!/\bWhatsApp\//i.test(request.headers.get("user-agent") ?? "")) return next();

  const url = new URL(request.url);
  const catalog = url.pathname.match(catalogPath);
  const programId = url.searchParams.get("program")?.trim();
  if (!catalog || !programId) return next();

  const [, locale = "ru", gender, age] = catalog;
  const program = getLocalizedProgramById(locale, programId);
  if (!program) return next();

  const audience = gender ? { gender, age: Number(age) } : undefined;
  const cover = getProgramCover(program, gender ?? "all", audience);
  if (!cover) return next();

  // Validators and ranges from the static catalog refer to a different HTML representation.
  const requestHeaders = new Headers(request.headers);
  for (const name of ["if-none-match", "if-modified-since", "range", "if-range"]) {
    requestHeaders.delete(name);
  }
  const response = await next(new Request(request, { headers: requestHeaders }));
  if (response.status !== 200 || !response.headers.get("content-type")?.startsWith("text/html")) {
    return response;
  }

  const previewUrl = new URL(url.pathname.replace(/\/$/, ""), url);
  previewUrl.searchParams.set("program", program.id);
  const preview = {
    "og:title": program.title,
    "og:description": program.tagline || program.title,
    "og:url": previewUrl.href,
    "og:image": new URL(cover, url).href,
    "og:image:alt": program.title,
  };

  const page = new HTMLRewriter()
    .on('head meta[property^="og:"]', {
      element(meta) {
        const property = meta.getAttribute("property");
        if (property === "og:image:width" || property === "og:image:height") {
          meta.remove();
        } else if (preview[property]) {
          meta.setAttribute("content", preview[property].replaceAll("&", "&amp;"));
        }
      },
    })
    .transform(response);

  const headers = new Headers(page.headers);
  headers.set("cache-control", "no-store");
  for (const name of ["etag", "last-modified", "accept-ranges"]) headers.delete(name);
  return new Response(page.body, { headers });
}
