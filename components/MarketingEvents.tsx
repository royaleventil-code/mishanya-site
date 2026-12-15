"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    gtag?: (...args: unknown[]) => void;
  }
}

export function MarketingEvents() {
  const pathname = usePathname();
  const lastTrackedPage = useRef("");
  const skipInitialMetaPageViewRef = useRef(true);

  useEffect(() => {
    // GA4 in GTM already measures page views and History API navigations.
    // The Meta bootstrap sends the first view. Ignore query-only changes.
    if (lastTrackedPage.current === pathname) return;
    lastTrackedPage.current = pathname;
    if (skipInitialMetaPageViewRef.current) {
      skipInitialMetaPageViewRef.current = false;
      return;
    }
    window.fbq?.("track", "PageView");
  }, [pathname]);

  return null;
}
