"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Home, Phone, Share2 } from "lucide-react";
import { toast } from "react-toastify";
import { AccessControls } from "@/components/agent/AgentCircle";
import "./deepsiam.css";
import "./seaTiles.css";
import { LanguageSwitch } from "./LanguageSwitch";
import { DeepSiamContactBar } from "./DeepSiamContactBar";

export type ConceptTile = { path: string; title: string; image: string | null; alt?: string };
export type ConceptHit = { id: string; name: string; short: string; path: string; thumb: string | null; cat: string };
export type ConceptFaq = { q: string; a: string };
export type ConceptLodgeLink = { href: string; label: string };

const norm = (t: string) => t.toLowerCase().replace(/['"`׳״’‘”“]/g, "");

const QUICK_HE = [
  { path: "/deepsiam/calendar", title: "יומן קורסים", tone: "tq" },
  { path: "/deepsiam/diving-school", title: "קורס צלילה באילת", tone: "peach" },
  { path: "/deepsiam/scuba-diving/diving-with-instructor", title: "צלילות עם מדריך", tone: "white" },
  { path: "/deepsiam/scuba-diving/equipment-for-rent", title: "השכרת ציוד צלילה", tone: "white" },
];

const QUICK_EN = [
  { path: "/deepsiam/calendar", title: "Course calendar", tone: "tq" },
  { path: "/en/deepsiam/diving-school", title: "Diving course in Eilat", tone: "peach" },
  { path: "/en/deepsiam/scuba-diving/diving-with-instructor", title: "Guided dives", tone: "white" },
  { path: "/en/deepsiam/scuba-diving/equipment-for-rent", title: "Scuba equipment rental", tone: "white" },
];

const QUICK_RU = [
  { path: "/deepsiam/calendar", title: "Календарь курсов", tone: "tq" },
  { path: "/ru/deepsiam/diving-school", title: "Курс дайвинга в Эйлате", tone: "peach" },
  { path: "/ru/deepsiam/scuba-diving/diving-with-instructor", title: "Погружения с гидом", tone: "white" },
  { path: "/ru/deepsiam/scuba-diving/equipment-for-rent", title: "Аренда снаряжения", tone: "white" },
];

const LODGE_HE: ConceptLodgeLink[] = [
  { href: "/deepsiam/promotions", label: "לינה באילת של Deep Siam" },
  { href: "/deepsiam/promotions/jacobeilat/divers-lodging-gold", label: "לינת צוללים זהב" },
  { href: "/deepsiam/promotions/jacobeilat/divers-lodging-savings", label: "לינת צוללים חיסכון" },
  { href: "/lodging", label: "אתר הלינה והזמנה" },
];

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="currentColor">
      <path d="M20.5 3.5A11 11 0 0 0 2.1 17.2L1 23l5.9-1.1A11 11 0 0 0 20.5 3.5zM12 20.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3.5.7.7-3.4-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.4-.7-1.6-.8s-.4-.1-.5.1-.6.8-.7.9-.3.2-.5.1a6.7 6.7 0 0 1-2-1.2 7.4 7.4 0 0 1-1.4-1.7c-.1-.2 0-.4.1-.5l.4-.4.2-.3a.5.5 0 0 0 0-.5c0-.1-.5-1.3-.7-1.7s-.4-.4-.5-.4h-.5a1 1 0 0 0-.7.3 2.9 2.9 0 0 0-.9 2.2 5 5 0 0 0 1.1 2.7 11.5 11.5 0 0 0 4.4 3.9 14 14 0 0 0 1.5.5 3.6 3.6 0 0 0 1.6.1 2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .2-1.2c-.1-.1-.2-.1-.4-.2z" />
    </svg>
  );
}

function IconShare({ token, locale }: { token: string; locale: "he" | "en" | "ru" }) {
  const copied = locale === "ru" ? "Ссылка скопирована" : locale === "en" ? "Link copied" : "הקישור הועתק";
  const copyPrompt = locale === "ru" ? "Скопируйте эту ссылку" : locale === "en" ? "Copy this link" : "העתק את הקישור";
  const shareLabel = locale === "ru" ? "Поделиться сайтом" : locale === "en" ? "Share this site" : "שיתוף האתר";
  const share = async () => {
    const url = locale === "he" ? `${window.location.origin}/c/${token}` : window.location.href.split("#")[0];
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ url });
        return;
      }
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success(copied, { rtl: locale === "he" });
    } catch {
      window.prompt(copyPrompt, url);
    }
  };
  return (
    <button type="button" className="ds-share" onClick={share} aria-label={shareLabel} data-testid="deepsiam-share">
      <Share2 className="h-4 w-4" aria-hidden />
    </button>
  );
}

export default function DeepSiamConcept({
  tiles,
  hits,
  productCount,
  sectionCount,
  shareToken,
  heading,
  locale = "he",
  lodgeLinks,
  seoIntro,
  seoFaqs,
}: {
  tiles: ConceptTile[];
  hits: ConceptHit[];
  productCount: number;
  sectionCount: number;
  shareToken: string;
  heading: string;
  locale?: "he" | "en" | "ru";
  lodgeLinks?: ConceptLodgeLink[];
  seoIntro?: string[];
  seoFaqs?: ConceptFaq[];
}) {
  const english = locale === "en";
  const russian = locale === "ru";
  const ltr = locale !== "he";
  const homeHref = russian ? "/ru/deepsiam" : english ? "/en/deepsiam" : "/deepsiam";
  const switchPath = "/deepsiam";
  const quick = russian ? QUICK_RU : english ? QUICK_EN : QUICK_HE;
  const lodges = lodgeLinks ?? LODGE_HE;
  const BackIcon = ltr ? ChevronLeft : ChevronRight;
  const AttrIcon = ltr ? ChevronRight : ChevronLeft;
  const copy = russian
    ? {
        brand: "Дайв-клуб Deep Siam",
        backHome: "На главную",
        attractions: "Достопримечательности Эйлата 360",
        phone: "Телефон",
        count: `${productCount} товаров в ${sectionCount} разделах`,
        search: "Поиск по каталогу",
        searchPlaceholder: "Поиск по всему каталогу",
        searchBtn: "Найти",
        found: (n: number) => `Найдено товаров: ${n}`,
        none: "Товары не найдены",
        lodging: "Проживание Deep Siam",
        contact: "Контакты",
        faq: "Частые вопросы",
      }
    : english
      ? {
          brand: "Deep Siam Dive Club",
          backHome: "Back to home",
          attractions: "Eilat attractions 360",
          phone: "Phone",
          count: `${productCount} products in ${sectionCount} sections`,
          search: "Search the catalog",
          searchPlaceholder: "Search the full catalog",
          searchBtn: "Search",
          found: (n: number) => `Found ${n} products`,
          none: "No products found",
          lodging: "Deep Siam lodging",
          contact: "Contact",
          faq: "Frequently asked questions",
        }
      : {
          brand: "מועדון צלילה דיפ סיאם",
          backHome: "חזרה לעמוד הראשי",
          attractions: "אטרקציות באילת 360",
          phone: "טלפון",
          count: `${productCount} מוצרים ב־${sectionCount} מדורים`,
          search: "חיפוש בקטלוג",
          searchPlaceholder: "חיפוש בכל הקטלוג",
          searchBtn: "חיפוש",
          found: (n: number) => `נמצאו ${n} מוצרים`,
          none: "לא נמצאו מוצרים",
          lodging: "לינה של Deep Siam",
          contact: "יצירת קשר",
          faq: "שאלות נפוצות",
        };
  const [q, setQ] = useState("");
  const [submitted, setSubmitted] = useState("");
  const query = norm((submitted || q).trim());
  const found = useMemo(
    () => (query ? hits.filter(h => norm(`${h.name} ${h.short} ${h.cat}`).includes(query)).slice(0, 30) : []),
    [hits, query],
  );

  return (
    <div className="ds-concept" dir={ltr ? "ltr" : "rtl"} lang={locale === "he" ? undefined : locale} data-testid="deepsiam-concept">
      <header className="ds-mhead" data-testid="deepsiam-mobile-header">
        <Link href="/" className="ds-iconbtn" aria-label={copy.backHome} data-testid="deepsiam-home">
          <Home className="h-5 w-5" aria-hidden strokeWidth={1.9} />
        </Link>
        <Link href={homeHref} className="ds-mlogo" data-testid="header-logo-mobile">
          <img src="/images/logo-deepsiam.svg" alt="Deep Siam" width={280} height={80} />
        </Link>
        <div className="ds-mtools">
          {ltr ? (
            <>
              <LanguageSwitch path={switchPath} locale={locale} appearance="flag" />
              <AccessControls variant="gear" tone="pills" locale={locale} />
            </>
          ) : (
            <>
              <AccessControls variant="gear" tone="pills" />
              <LanguageSwitch path={switchPath} locale="he" appearance="flag" />
            </>
          )}
        </div>
      </header>
      <div className="ds-top">
        <header className="ds-nav">
          <Link href={homeHref} className="ds-brand" data-testid="header-logo">
            <img src="/images/logo-deepsiam.svg" alt="Deep Siam" width={280} height={80} />
            <span className="ds-brand-name" data-testid="site-title">{copy.brand}</span>
          </Link>
          <div className="ds-actions">
            <Link href="/" className="ds-back">
              <BackIcon className="h-4 w-4" aria-hidden />
              {copy.attractions}
            </Link>
            <span className="ds-contacts">
              <a className="ds-dot phone" href="tel:0542444505" aria-label={copy.phone}>
                <Phone className="h-4 w-4" aria-hidden />
              </a>
              <a className="ds-dot wa" href="https://wa.me/972542444505" aria-label="WhatsApp">
                <WhatsAppIcon />
              </a>
            </span>
            <LanguageSwitch path={switchPath} locale={locale} />
            <div className="ds-auth-slot">
              <AccessControls tone="pills" locale={locale} />
            </div>
          </div>
        </header>
        <div className="ds-crumb-wrap">
          <Link href="/" className="ds-crumb">
            <BackIcon className="h-4 w-4" aria-hidden />
            {copy.attractions}
          </Link>
          <div className="ds-auth-below">
            <AccessControls tone="pills" locale={locale} />
          </div>
        </div>
      </div>
      <section className="ds-hero" aria-label={locale === "he" ? "דיפ סיאם" : "Deep Siam"}>
        <IconShare token={shareToken} locale={locale} />
        <div className="ds-pills">
          {quick.map(item => (
            <Link key={item.path} href={item.path} className={`ds-pill ${item.tone}`}>{item.title}</Link>
          ))}
        </div>
      </section>
      <h1 className="ds-heading">{heading}</h1>
      <p className="ds-count">{copy.count}</p>
      <form
        className="ds-search"
        role="search"
        onSubmit={e => {
          e.preventDefault();
          setSubmitted(q.trim());
        }}
      >
        <label className="sr-only" htmlFor="ds-q">{copy.search}</label>
        <input
          id="ds-q"
          value={q}
          onChange={e => {
            setQ(e.target.value);
            setSubmitted("");
          }}
          placeholder={copy.searchPlaceholder}
          enterKeyHint="search"
        />
        <button type="submit">{copy.searchBtn}</button>
      </form>
      <p className="ds-attr">
        <Link href="/" className="ds-attr-link">
          {copy.attractions}
          <AttrIcon className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </p>
      {query && (
        <div className="ds-results" data-testid="deepsiam-results">
          <p className="ds-count">{found.length ? copy.found(found.length) : copy.none}</p>
          {found.map(h => (
            <Link key={h.id} href={h.path} className="ds-hit">
              {h.thumb ? <img src={h.thumb} alt={h.name} /> : <i />}
              <span>
                <b>{h.name}</b>
                <small>{h.cat}</small>
              </span>
            </Link>
          ))}
        </div>
      )}
      <div className="ds-tiles">
        {tiles.map(t => (
          <Link key={t.path} href={t.path} className="ds-tile">
            <span className="ds-tile-mast">
              <span className="ds-tile-kicker">
                <svg className="ds-tile-ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M2 15c1.8 0 2.2-2 4-2s2.2 2 4 2 2.2-2 4-2 2.2 2 4 2 2.2-2 4-2" />
                  <path d="M2 19c1.8 0 2.2-2 4-2s2.2 2 4 2 2.2-2 4-2 2.2 2 4 2 2.2-2 4-2" />
                </svg>
                <span>{t.title}</span>
              </span>
              <svg className="ds-tile-wave" viewBox="0 0 400 24" preserveAspectRatio="none" aria-hidden="true">
                <path d="M0 14c30 10 60 10 90 0s60-10 90 0 60 10 90 0 60-10 90 0 60 10 90 0 30 6 40 6V24H0Z" fill="currentColor" />
              </svg>
            </span>
            <span className="ds-tile-body">
              <span className="ds-tile-plate">
                {t.image ? <img src={t.image} alt={t.alt || t.title} /> : <i />}
              </span>
            </span>
          </Link>
        ))}
      </div>
      <nav className="ds-lodge-links" aria-label={copy.lodging}>
        {lodges.map(link => (
          <Link key={link.href} href={link.href} className="ds-lodge-link">{link.label}</Link>
        ))}
      </nav>
      {ltr && ((seoIntro && seoIntro.length > 0) || (seoFaqs && seoFaqs.length > 0)) && (
        <section className="ds-seo-note" data-testid={russian ? "deepsiam-ru-seo" : "deepsiam-en-seo"}>
          {seoIntro?.map(text => <p key={text}>{text}</p>)}
          {seoFaqs && seoFaqs.length > 0 && (
            <>
              <h2>{copy.faq}</h2>
              {seoFaqs.map(faq => (
                <details key={faq.q}>
                  <summary>{faq.q}</summary>
                  <p>{faq.a}</p>
                </details>
              ))}
            </>
          )}
        </section>
      )}
      <div className="ds-floats" aria-label={copy.contact}>
        <a className="phone" href="tel:0542444505" aria-label={copy.phone}>
          <Phone className="h-6 w-6" aria-hidden />
        </a>
        <a className="wa" href="https://wa.me/972542444505" aria-label="WhatsApp">
          <WhatsAppIcon />
        </a>
      </div>
      <DeepSiamContactBar locale={locale} />
    </div>
  );
}
