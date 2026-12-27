import Link from "next/link";
import { Phone } from "lucide-react";
import { AccessControls } from "@/components/agent/AgentCircle";
import { CLUB_TEL, CLUB_WA, LODGING_BOOKING_ENABLED } from "./lodgingReference";
import { PRIVATE_BOOKING_URL } from "./lodgingUnits";
import { PRIVATE_LODGING_IDS, getCategory, productsOf } from "./catalog";
import { ContentBlocks, ProductCard } from "./views";
import { CentralParkSection } from "./CentralParkSection";
import { LanguageSwitch } from "./LanguageSwitch";
import { CpGallery, CpShare } from "./CpInteractive";
import {
  CENTRAL_PARK_ADDRESS,
  CENTRAL_PARK_CATEGORY,
  CENTRAL_PARK_UNITS,
  centralParkBookingHref,
  centralParkByPath,
  isCentralParkId,
} from "./centralPark";
import { centralParkNightlyPrices, centralParkPriceText } from "./centralParkPrices";
import "./centralPark.css";

const L = (path: string, base?: string) => (base && path.startsWith("/deepsiam") ? base + path.slice("/deepsiam".length) : path);

function WhatsIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 004.74 1.21c5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm0 18.15c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 01-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24s8.24 3.7 8.24 8.24-3.7 8.24-8.24 8.24zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.17.25-.64.81-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07s.89 2.4 1.01 2.57c.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.23-.16-.48-.29z" />
    </svg>
  );
}

function Chrome() {
  return (
    <header className="cp-nav">
      <Link href="/deepsiam" className="cp-brand">
        <img src="/images/logo-deepsiam.svg" alt="Deep Siam" width={280} height={80} />
        <b>מועדון צלילה דיפ סיאם</b>
      </Link>
      <div className="cp-nav-end">
        <a className="cp-ico" href={CLUB_TEL} aria-label="טלפון"><Phone className="h-4 w-4" aria-hidden /></a>
        <a className="cp-ico wa" href={CLUB_WA} target="_blank" rel="noopener noreferrer" aria-label="וואטסאפ"><WhatsIcon /></a>
        <AccessControls tone="pills" />
      </div>
    </header>
  );
}

function EnSwitch({ path }: { path: string }) {
  return (
    <div className="flex justify-start px-1">
      <LanguageSwitch path={path} locale="he" />
    </div>
  );
}

function Trail({ base, current }: { base?: string; current?: string }) {
  const items = [
    { href: "/deepsiam", label: "מועדון צלילה דיפ סיאם" },
    { href: "/lodging", label: "לינה באילת" },
    { href: CENTRAL_PARK_CATEGORY, label: "לינה פרטית" },
  ];
  return (
    <nav className="cp-crumbs" aria-label="ניווט">
      {items.map((item, i) => (
        <span key={item.href}>
          {i > 0 && <span aria-hidden="true"> ‹ </span>}
          {current || item.href !== CENTRAL_PARK_CATEGORY ? <Link href={L(item.href, base)}>{item.label}</Link> : <b>{item.label}</b>}
        </span>
      ))}
      {current && <span><span aria-hidden="true"> ‹ </span><b>{current}</b></span>}
    </nav>
  );
}

function BookActions({ id }: { id: string }) {
  return (
    <div className="cp-actions">
      {LODGING_BOOKING_ENABLED && (
        <Link className="cp-btn solid" href={centralParkBookingHref(id)} data-testid="central-park-book">בקשת הזמנה באתר</Link>
      )}
      <a className="cp-btn ghost" href={PRIVATE_BOOKING_URL} target="_blank" rel="noopener noreferrer" data-testid="central-park-buy">לרכישה</a>
    </div>
  );
}

/** Private lodging catalog: the five new suites, then the existing units unchanged. */
export async function PrivateLodgingCatalog({ base }: { base?: string }) {
  const category = getCategory(CENTRAL_PARK_CATEGORY);
  if (!category) return null;
  const existing = productsOf(category).filter(product => !PRIVATE_LODGING_IDS.has(product.id) && !isCentralParkId(product.id));
  return (
    <div className="cp" dir="rtl" data-testid="central-park-catalog">
      <Chrome />
      <div className="cp-wrap">
        {!base && <EnSwitch path={CENTRAL_PARK_CATEGORY} />}
        <Trail base={base} />
        <header className="cp-head">
          <div>
            <h1>{category.seo?.h1 || category.title}</h1>
            <p>סוויטות סנטרל פארק רזידנס לצד יחידות הלינה הפרטית. המחיר ללילה, כשהוא מפורסם, מופיע על כל סוויטה.</p>
          </div>
          <CpShare path={L(category.path, base)} label="שיתוף לינה פרטית" className="inline" />
        </header>
        {category.intro && category.intro.length > 0 && (
          <section className="cp-note"><ContentBlocks blocks={category.intro} base={base} /></section>
        )}
        <CentralParkSection base={base} />
        <h2 className="cp-h2">סוויטות ויחידות פרטיות נוספות</h2>
        <div className="cp-legacy">
          {existing.map(product => <ProductCard key={product.id} p={product} base={base} />)}
        </div>
      </div>
    </div>
  );
}

/** Dedicated unit page: unique H1/H2, full description, amenities and FAQ. */
export async function CentralParkDetail({ path, base }: { path: string; base?: string }) {
  const unit = centralParkByPath(path);
  if (!unit) return null;
  const prices = await centralParkNightlyPrices();
  const priceText = centralParkPriceText(prices[unit.id]);
  return (
    <div className="cp" dir="rtl" data-testid="central-park-detail">
      <Chrome />
      <div className="cp-wrap">
        {!base && <EnSwitch path={unit.path} />}
        <Trail base={base} current={unit.name} />
        <nav className="cp-tabs" aria-label="סוויטות סנטרל פארק">
          {CENTRAL_PARK_UNITS.map(item => (
            <Link key={item.id} href={L(item.path, base)} aria-current={item.id === unit.id ? "page" : undefined}>{item.tab}</Link>
          ))}
        </nav>
        <div className="cp-detail">
          <div className="cp-lead">
            <CpGallery images={unit.images} alt={unit.h1} sharePath={L(unit.path, base)} shareLabel={`שיתוף ${unit.name}`} />
            <p className="cp-badge">חדש · סנטרל פארק רזידנס</p>
            <h1>{unit.h1}</h1>
            <h2>{unit.h2}</h2>
            <ul className="cp-chips">
              <li>{unit.facts.guests}</li>
              <li>{unit.facts.bedrooms}</li>
              <li>{unit.facts.size}</li>
              <li>{unit.facts.floor}</li>
            </ul>
            <p className="cp-sum">{unit.card}</p>
          </div>
          <aside className="cp-aside">
            <b>{unit.name}</b>
            <span className="cp-price" data-testid="central-park-price">{priceText}</span>
            <BookActions id={unit.id} />
            <p className="cp-fine">{prices[unit.id] != null ? "החל מהמחיר ללילה באתר המקור. הסכום הסופי לפי התאריכים." : "הזמינות והמחיר נבדקים מול המועדון לפי התאריכים. אין כאן מחיר ללילה."}</p>
            <p className="cp-fine">{CENTRAL_PARK_ADDRESS}.</p>
            <p className="cp-fine"><a href={unit.source} target="_blank" rel="noopener noreferrer">המקור באתר deepsiam.co.il</a></p>
          </aside>
          <div className="cp-story">
            <h2>מה יש בדירה</h2>
            <ul className="cp-ams">
              {unit.amenities.map(item => <li key={item}>{item}</li>)}
            </ul>
            {unit.sections.map(section => (
              <section key={section.h2}>
                <h2>{section.h2}</h2>
                {section.p.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
              </section>
            ))}
            {unit.faq.length > 0 && (
              <section>
                <h2>שאלות נפוצות</h2>
                {unit.faq.map(faq => (
                  <details key={faq.q} className="cp-faq">
                    <summary>{faq.q}</summary>
                    <p>{faq.a}</p>
                  </details>
                ))}
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
