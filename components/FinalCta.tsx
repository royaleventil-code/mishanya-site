"use client";

import { WhatsAppIcon } from "./WhatsAppIcon";
import { motion, useReducedMotion } from "framer-motion";
import { BidiText } from "@/components/BidiText";
import { getDictionary } from "@/lib/dictionaries";
import type { Locale } from "@/lib/i18n";
import { getWhatsAppMessages, whatsappLink } from "@/lib/whatsapp";

type Props = {
  locale?: Locale;
  accent: string;
};

export function FinalCta({ locale = "ru", accent }: Props) {
  const reduce = useReducedMotion();
  const dict = getDictionary(locale);
  const waMessages = getWhatsAppMessages(locale);

  return (
    <section className="bg-[#0f0f14] text-white">
      <div className="relative mx-auto max-w-3xl overflow-hidden px-5 pb-10 pt-16 text-center sm:px-6 sm:pb-14 sm:pt-24">
        <div
          className="pointer-events-none absolute -left-16 -top-16 h-64 w-64 rounded-full opacity-30 blur-[90px]"
          style={{ background: accent }}
        />
        <div className="pointer-events-none absolute -bottom-16 -right-16 h-64 w-64 rounded-full bg-[#5e5ce6] opacity-30 blur-[90px]" />

        <motion.div
          initial={reduce ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="relative z-10"
        >
          <h2 className="font-[family-name:var(--font-nunito)] text-3xl font-black tracking-tight sm:text-4xl">
            {dict.catalog.finalCta.title}
          </h2>
          <p className="mt-3 text-sm text-white/70 sm:text-base">
            <BidiText locale={locale}>{dict.catalog.finalCta.description}</BidiText>
          </p>
          <a
            href={whatsappLink(waMessages.default)}
            target="_blank"
            rel="noopener noreferrer"
            className="cta-glow mt-8 inline-flex items-center gap-2 rounded-full bg-[var(--color-whatsapp)] px-7 py-4 text-base font-black text-white transition active:scale-95"
            style={{ ["--cta-glow-color" as unknown as string]: "rgba(37,211,102,0.45)" }}
          >
            <WhatsAppIcon size={20} />
            <BidiText locale={locale}>{dict.common.writeWhatsapp}</BidiText>
          </a>
        </motion.div>
      </div>
    </section>
  );
}
