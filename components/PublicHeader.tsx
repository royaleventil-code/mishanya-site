"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Snowflake } from "lucide-react";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { Dialog } from "@/components/album/Dialog";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { useAutoHideHeader } from "@/components/useAutoHideHeader";
import { useAlbumMotion } from "@/components/album/useAlbumMotion";
import { getDictionary } from "@/lib/dictionaries";
import { localePath, type Locale } from "@/lib/i18n";
import { getWhatsAppMessages, whatsappLink } from "@/lib/whatsapp";
import s from "./album/album.module.css";

export function PublicHeader({ locale = "ru", theme = "light", langHrefOverrides, home = false }: {
  locale?: Locale;
  theme?: "light" | "dark";
  langHrefOverrides?: Partial<Record<Locale, string>>;
  home?: boolean;
}) {
  const { isVisible, showHeader, isAtTop } = useAutoHideHeader();
  const path = usePathname();
  useAlbumMotion(path);
  const [menu, setMenu] = useState(false);
  const { common, brand } = getDictionary(locale);
  const he = locale === "he";
  const label = he ? "תפריט" : "Меню";
  const nav = [
    ["/all", common.programs],
    ["/gallery", common.gallery],
    ["/#reviews", he ? "המלצות" : "Отзывы"],
    ["/holiday/new-year", he ? "השנה החדשה" : "Новый год"],
  ];
  const more = [
    ["/about", common.about], ["/formats", common.formats], ["/quests", he ? "קווסטים" : "Квесты"],
    ["/faq", common.faqShort], ["/contacts", common.contacts],
  ];
  const link = ([url, title]: string[]) => {
    const href = url === "/#reviews" ? `${localePath(locale)}#reviews` : localePath(locale, url);
    const seasonal = url === "/holiday/new-year";
    return (
      <Link key={href} href={href} prefetch={false} aria-current={path === href ? "page" : undefined}
        className={seasonal ? s.season : undefined} onClick={() => setMenu(false)}>
        {seasonal && <Snowflake size={23} strokeWidth={2.5} aria-hidden />}{title}
      </Link>
    );
  };

  return (
    <header data-album-header="" data-top={isAtTop} data-theme={theme} onFocusCapture={showHeader}
      className={`${s.header} ${home ? s.homeHeader : ""} ${isVisible || menu ? "" : s.hiddenHeader}`}>
      <div className={`${s.wrap} ${s.bar}`}>
        <Link href={localePath(locale)} aria-label={brand.logoAlt} className={s.brand}>
          <Image src={`/album/logo-${locale}.webp`} alt={brand.logoAlt} width={320} height={he ? 208 : 266} loading="eager" />
        </Link>
        <nav aria-label={he ? "ניווט ראשי" : "Главная навигация"} className={s.nav}>
          {nav.map(link)}
        </nav>
        <div className={s.quick}>{link(nav[3])}</div>
        <div className={s.actions}>
          <LanguageSwitch locale={locale} theme={theme} compact hrefOverrides={langHrefOverrides} />
          <a className={s.whatsapp} aria-label={common.writeWhatsapp} href={whatsappLink(getWhatsAppMessages(locale).default)}
            target="_blank" rel="noreferrer">
            <WhatsAppIcon /><span>WhatsApp</span>
          </a>
          <button className={s.menu} aria-label={label} aria-haspopup="dialog" aria-expanded={menu}
            onClick={() => setMenu(true)} type="button"><Menu aria-hidden /></button>
        </div>
      </div>
      {menu && (
        <Dialog label={label} close={() => setMenu(false)} locale={locale}>
          <h2 className={s.dialogTitle}>{label}</h2>
          <nav aria-label={label} className={s.mobileNav}>
            {nav.concat(more).map(link)}
            <a href={whatsappLink(getWhatsAppMessages(locale).default)} target="_blank" rel="noreferrer">
              <WhatsAppIcon />{common.writeWhatsapp}
            </a>
          </nav>
        </Dialog>
      )}
    </header>
  );
}
