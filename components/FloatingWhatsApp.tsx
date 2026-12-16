"use client";

import { WhatsAppIcon } from "./WhatsAppIcon";
import { usePathname } from "next/navigation";
import { getDictionary } from "@/lib/dictionaries";
import type { Locale } from "@/lib/i18n";
import { getWhatsAppMessages, whatsappLink } from "@/lib/whatsapp";

// Album pages have contextual WhatsApp links. Keep their card and gallery controls clear.
const HOME_PATHS = new Set(["", "/", "/ru", "/he"]);

function normalizePath(pathname: string) {
  return pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
}

export function FloatingWhatsApp({ locale = "ru" }: { locale?: Locale }) {
  const pathname = normalizePath(usePathname() ?? "");
  const dict = getDictionary(locale);
  const waMessages = getWhatsAppMessages(locale);

  // New Year has its own CTA carrying the selected program and duration.
  const catalog = /^\/(?:ru\/|he\/)?(?:all|gallery|programs\/[^/]+|(?:girl|boy)\/\d+)$/.test(pathname);
  if (HOME_PATHS.has(pathname) || catalog || pathname.startsWith("/admin") || /^\/(ru|he)\/holiday\/new-year(?:\/|$)/.test(pathname)) {
    return null;
  }

  // Кнопка всегда в одной точке: снизу, с противоположной стороны от кнопки доступности

  return (
    <aside aria-label={dict.common.whatsapp}>
    <a
      href={whatsappLink(waMessages.default)}
      target="_blank"
      rel="noreferrer"
      aria-label={dict.common.writeWhatsapp}
      title={dict.common.writeWhatsapp}
      className={`fixed bottom-3 end-3 z-[45] inline-flex h-12 w-12 items-center justify-center rounded-full border-2 border-white bg-[#12864d] text-white shadow-[0_14px_32px_rgba(18,140,78,0.34)] transition hover:scale-105 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-[rgba(37,211,102,0.35)] active:scale-95 motion-reduce:transition-none sm:bottom-6 sm:end-6 sm:h-14 sm:w-14 print:hidden`}
      style={{ marginBottom: "env(safe-area-inset-bottom)" }}
    >
      <WhatsAppIcon size={25} />
    </a>
    </aside>
  );
}
