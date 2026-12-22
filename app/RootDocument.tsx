import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { A11yProvider } from "@/components/A11yProvider";
import { AccessibilityWidget } from "@/components/AccessibilityWidget";
import { DocumentBootScripts } from "@/components/DocumentBootScripts";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";
import { MarketingEvents } from "@/components/MarketingEvents";
import { MarketingPixels } from "@/components/MarketingPixels";
import { A11Y_BOOT_SCRIPT } from "@/lib/a11y";
import type { Locale } from "@/lib/i18n";
import { LANGUAGE_AUTO_SCRIPT } from "@/lib/language-auto";
import { LOCALE_CONFIG } from "@/lib/i18n";
import { getDictionary } from "@/lib/dictionaries";
import { GOOGLE_PLACE_URL } from "@/lib/google-reviews";
import {
  BRAND_ALIASES,
  HOME_WHATSAPP_PREVIEW_IMAGE,
  SITE_URL,
  siteUrl,
} from "@/lib/seo";
import { WA_NUMBER } from "@/lib/whatsapp";
import { marketingBootstrap } from "@/shared/marketing-analytics";
import "./globals.css";
import "./site-fonts.css";

const GOOGLE_TAG_MANAGER_ID = "GTM-NBGL3X4H";
const GOOGLE_TAG_MANAGER_BOOT_SCRIPT = `
  if (window.mishanyaMarketing) (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
  new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
  j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
  'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
  })(window,document,'script','dataLayer','${GOOGLE_TAG_MANAGER_ID}');
`;
const GOOGLE_TAG_MANAGER_EVENT_BRIDGE_SCRIPT = marketingBootstrap(WA_NUMBER);

export function createRootMetadata(locale: Locale): Metadata {
  const dict = getDictionary(locale);
  const localeConfig = LOCALE_CONFIG[locale];
  const googleSiteVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim();

  return {
    metadataBase: new URL(SITE_URL),
    title: `${dict.brand.name} - ${locale === "he" ? "הפעלות וימי הולדת לילדים בישראל" : "аниматоры и детские праздники в Израиле"}`,
    description: dict.brand.siteDescription,
    applicationName: dict.brand.name,
    openGraph: {
      type: "website",
      locale: localeConfig.ogLocale,
      siteName: dict.brand.name,
      title: `${dict.brand.name} - ${locale === "he" ? "הפעלות וימי הולדת לילדים בישראל" : "аниматоры и детские праздники в Израиле"}`,
      description: dict.brand.siteDescription,
      images: [
        {
          url: HOME_WHATSAPP_PREVIEW_IMAGE,
          width: 1200,
          height: 1200,
          alt: dict.brand.name,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: dict.brand.name,
      description: dict.brand.siteDescription,
      images: [HOME_WHATSAPP_PREVIEW_IMAGE],
    },
    verification: googleSiteVerification
      ? {
          google: googleSiteVerification,
        }
      : undefined,
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#fafafa",
};

function rootJsonLd(locale: Locale) {
  const dict = getDictionary(locale);
  const localePath = locale === "ru" ? "/ru" : "/he";

  return [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": siteUrl("/#website"),
      name: dict.brand.name,
      alternateName: BRAND_ALIASES,
      description: dict.brand.siteDescription,
      url: siteUrl(localePath),
      inLanguage: ["ru", "he"],
      publisher: {
        "@id": siteUrl("/#organization"),
      },
    },
    {
      "@context": "https://schema.org",
      "@type": ["LocalBusiness", "EntertainmentBusiness"],
      "@id": siteUrl("/#organization"),
      name: dict.brand.name,
      alternateName: BRAND_ALIASES,
      description: dict.brand.footerDescription,
      url: siteUrl(localePath),
      logo: siteUrl(dict.brand.logo),
      image: siteUrl(HOME_WHATSAPP_PREVIEW_IMAGE),
      telephone: "+972546163260",
      email: "royal.eventil@gmail.com",
      foundingDate: "2015",
      availableLanguage: ["Russian", "Hebrew"],
      hasMap: GOOGLE_PLACE_URL,
      address: {
        "@type": "PostalAddress",
        addressLocality: "Kiryat Yam",
        postalCode: "29082",
        addressCountry: "IL",
      },
      areaServed: [
        { "@type": "City", name: "Netanya" },
        { "@type": "City", name: "Tel Aviv" },
        { "@type": "City", name: "Haifa" },
        { "@type": "City", name: "Ashdod" },
        { "@type": "City", name: "Jerusalem" },
        { "@type": "City", name: "Beer Sheva" },
        { "@type": "City", name: "Kiryat Yam" },
        { "@type": "City", name: "Kiryat Bialik" },
        { "@type": "City", name: "Kiryat Motzkin" },
        { "@type": "City", name: "Kiryat Ata" },
        { "@type": "City", name: "Rishon LeZion" },
        { "@type": "Country", name: "Israel" },
      ],
      knowsLanguage: ["ru", "he"],
      contactPoint: {
        "@type": "ContactPoint",
        telephone: "+972546163260",
        contactType: "customer service",
        availableLanguage: ["Russian", "Hebrew"],
      },
      sameAs: [
        "https://www.instagram.com/show.mishanya/",
        "https://www.facebook.com/royaleventisrael/",
        "https://www.youtube.com/channel/UCo189jVSku-2H_0Rgrw9JCw",
        GOOGLE_PLACE_URL,
      ],
    },
  ];
}

export function RootDocument({
  children,
  locale,
  marketing = true,
  showFloatingWhatsApp = true,
  showAccessibilityWidget = true,
}: Readonly<{
  children: React.ReactNode;
  locale: Locale;
  marketing?: boolean;
  showFloatingWhatsApp?: boolean;
  showAccessibilityWidget?: boolean;
}>) {
  const localeConfig = LOCALE_CONFIG[locale];
  const dict = getDictionary(locale);

  return (
    <html
      data-scroll-behavior="smooth"
      lang={localeConfig.htmlLang}
      dir={localeConfig.dir}
      // Классы режимов доступности добавляются до гидрации boot-скриптом
      suppressHydrationWarning
    >
      <head>
        {/* Same-origin performance beacons must not receive query strings either. */}
        <meta name="referrer" content={marketing ? "strict-origin" : "no-referrer"} />
        <link rel="preload" as="font" type="font/woff2" crossOrigin="anonymous"
          href={locale === "he" ? "/fonts/noto-sans-hebrew-hebrew.woff2"
            : marketing ? "/fonts/nunito-cyrillic.woff2" : "/fonts/inter-cyrillic.woff2"} />
        {locale === "he" && marketing && <link rel="preload" as="font" type="font/woff2" crossOrigin="anonymous"
          href="/fonts/fredoka-hebrew.woff2" />}
      </head>
      <body className="min-h-screen antialiased">
        <DocumentBootScripts>
          {/* До аналитики: заход засчитывается один раз, уже на нужном языке */}
          {marketing && locale === "ru" && <script dangerouslySetInnerHTML={{ __html: LANGUAGE_AUTO_SCRIPT }} />}
          {marketing && <script dangerouslySetInnerHTML={{ __html: GOOGLE_TAG_MANAGER_EVENT_BRIDGE_SCRIPT }} />}
          {marketing && <script dangerouslySetInnerHTML={{ __html: GOOGLE_TAG_MANAGER_BOOT_SCRIPT }} />}
          {/* Восстанавливает включённые режимы доступности до первой отрисовки */}
          <script dangerouslySetInnerHTML={{ __html: A11Y_BOOT_SCRIPT }} />
          {/* Static exports have no request-time query. Mask only the unfiltered first paint. */}
          {marketing && <script dangerouslySetInnerHTML={{ __html:
            'if (/[?&](hero|category|program|q|guests|budget|spoken|place|order)=/.test(location.search)) document.documentElement.dataset.catalogQuery="";'
          }} />}
        </DocumentBootScripts>
        {/* Google Tag Manager (noscript) */}
        {marketing && <noscript>
          <iframe
            src={`https://www.googletagmanager.com/ns.html?id=${GOOGLE_TAG_MANAGER_ID}`}
            height={0}
            width={0}
            style={{ display: "none", visibility: "hidden" }}
            referrerPolicy="no-referrer"
            title="Google Tag Manager"
          />
        </noscript>}
        {/* End Google Tag Manager (noscript) */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            // экранируем «<», чтобы текст с "</script>" не мог сломать inline-скрипт
            __html: JSON.stringify(rootJsonLd(locale)).replace(/</g, "\\u003c"),
          }}
        />
        <a href="#main" className="skip-link">
          {dict.a11y.skipToContent}
        </a>
        {marketing && <>
          <MarketingPixels />
          <Suspense fallback={null}>
            <MarketingEvents />
          </Suspense>
        </>}
        <A11yProvider>{children}</A11yProvider>
        {showFloatingWhatsApp ? <FloatingWhatsApp locale={locale} /> : null}
        {showAccessibilityWidget ? <AccessibilityWidget locale={locale} /> : null}
      </body>
    </html>
  );
}
