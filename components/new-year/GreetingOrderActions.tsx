import { ArrowLeft, ArrowRight, MessageCircle } from "lucide-react";
import { greetingQuizPath, newYearWhatsAppLabel } from "@/data/new-year";
import type { Locale } from "@/lib/i18n";
import s from "./greeting-order.module.css";

export function GreetingOrderActions({ locale, inquiryHref }: { locale: Locale; inquiryHref: string }) {
  const he = locale === "he";
  return <div className={s.dock}>
    <a href={inquiryHref} className={s.inquiry} target="_blank" rel="noopener noreferrer">
      <MessageCircle size={20} aria-hidden /><span>{he ? "להזמנה בוואטסאפ" : newYearWhatsAppLabel.ru}</span>
    </a>
    {/* The Russian form has its own root layout. Follow the link without client routing. */}
    <a href={greetingQuizPath} className={s.order} title={he ? "טופס ההזמנה ברוסית" : undefined}>{he ? <>ביצוע הזמנה<ArrowLeft size={18} aria-hidden /></> : <>Заказать<ArrowRight size={18} aria-hidden /></>}</a>
  </div>;
}
