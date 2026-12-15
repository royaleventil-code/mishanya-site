import { ClipboardList, MessageCircle } from "lucide-react";
import { greetingQuizPath, newYearWhatsAppLabel } from "@/data/new-year";
import s from "./greeting-order.module.css";

export function GreetingOrderActions({ inquiryHref, price }: { inquiryHref: string; price: number }) {
  return <div className={s.dock}>
    <div className={s.actions}>
      <a href={inquiryHref} className={s.inquiry} target="_blank" rel="noopener noreferrer">
        <MessageCircle size={19} aria-hidden /><span>{newYearWhatsAppLabel.ru}</span>
      </a>
      {/* The form has its own root layout. Navigate directly without a router request first. */}
      <a href={greetingQuizPath} className={s.order}><ClipboardList size={19} aria-hidden />Заказать</a>
    </div>
    <p className={s.mobilePrice}>Именное видеопоздравление · <bdi>{price} ₪</bdi></p>
  </div>;
}
