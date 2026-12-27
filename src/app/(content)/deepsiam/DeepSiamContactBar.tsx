"use client";

import { Phone } from "lucide-react";

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true" fill="currentColor">
      <path d="M20.5 3.5A11 11 0 0 0 2.1 17.2L1 23l5.9-1.1A11 11 0 0 0 20.5 3.5zM12 20.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3.5.7.7-3.4-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.4-.7-1.6-.8s-.4-.1-.5.1-.6.8-.7.9-.3.2-.5.1a6.7 6.7 0 0 1-2-1.2 7.4 7.4 0 0 1-1.4-1.7c-.1-.2 0-.4.1-.5l.4-.4.2-.3a.5.5 0 0 0 0-.5c0-.1-.5-1.3-.7-1.7s-.4-.4-.5-.4h-.5a1 1 0 0 0-.7.3 2.9 2.9 0 0 0-.9 2.2 5 5 0 0 0 1.1 2.7 11.5 11.5 0 0 0 4.4 3.9 14 14 0 0 0 1.5.5 3.6 3.6 0 0 0 1.6.1 2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .2-1.2c-.1-.1-.2-.1-.4-.2z" />
    </svg>
  );
}

function openSiteChat() {
  document.querySelector<HTMLButtonElement>('[data-testid="site-chat-open"]')?.click();
}

/** Mobile contact bar. Chat still opens the existing site launcher; only the button moves here. */
export function DeepSiamContactBar({ locale }: { locale: "he" | "en" | "ru" }) {
  const chatLabel = locale === "ru"
    ? "Открыть чат с цифровым помощником Ициком"
    : locale === "he"
      ? "פתיחת צ'אט עם העוזר הדיגיטלי איציק"
      : "Open AI chat with Itzik";
  const waLabel = locale === "he" ? "וואטסאפ" : "WhatsApp";
  const phoneLabel = locale === "ru" ? "Телефон" : locale === "he" ? "טלפון" : "Phone";
  const contactLabel = locale === "ru" ? "Контакты" : locale === "he" ? "יצירת קשר" : "Contact";
  return (
    <nav className="ds-contact-bar" aria-label={contactLabel} data-testid="deepsiam-contact-bar">
      <button type="button" className="ds-cbtn ds-cbtn-ai" onClick={openSiteChat} aria-label={chatLabel} data-testid="deepsiam-ai-chat">
        <img src="/images/itzik-avatar.jpg" alt="" width={28} height={28} />
        <span>AI</span>
      </button>
      <a className="ds-cbtn wa" href="https://wa.me/972542444505" aria-label={waLabel}>
        <WhatsAppIcon />
        <span>{waLabel}</span>
      </a>
      <a className="ds-cbtn" href="tel:0542444505" aria-label={phoneLabel}>
        <Phone className="h-5 w-5" aria-hidden />
        <span>{phoneLabel}</span>
      </a>
    </nav>
  );
}
