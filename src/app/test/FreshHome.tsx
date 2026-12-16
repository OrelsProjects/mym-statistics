import Link from "next/link";
import { IBM_Plex_Sans_Hebrew, Karantina } from "next/font/google";
import {
  AGENT_ENTRY_PATH,
  ATTRACTIONS_PATH,
  DIVING_PATH,
  HOME_LOGO_PATH,
  HOME_NAME,
  LODGING_PATH,
  LOGIN_PATH,
  PHONE_HREF,
  WHATSAPP_HREF,
  absolutePublicUrl,
  attractionHref,
  type HomeSearch,
} from "@/lib/homePage";
import { ScrollToResults } from "@/app/home/ScrollToResults";
import { ShareButton } from "@/app/home/ShareButton";
import { WelcomeChat } from "@/app/home/WelcomeChat";
import { DIVE_LINKS, INTRO_DIVE_FACTS, INTRO_DIVE_HREF, desertFeatures, featuredStays, shoreFeatures, type Feature } from "./content";
import { DepthGauge } from "./DepthGauge";
import "./fresh.css";

const display = Karantina({ subsets: ["hebrew", "latin"], weight: ["400"], display: "swap", variable: "--f-display" });
const body = IBM_Plex_Sans_Hebrew({ subsets: ["hebrew", "latin"], weight: ["400", "500", "600"], display: "swap", variable: "--f-body" });

const PREVIEW_PATH = "/test";
const DESERT_PATH = attractionHref("/sochnim/desert-trips");
const MARINE_PATH = attractionHref("/sochnim/marine-activity");
const SUGGESTIONS = ["צלילת היכרות", "ג'יפים", "שייט", "סוויטה"];

const STRATA = [
  {
    key: "desert",
    mark: "+800",
    unit: "מטר מעל הים",
    title: "אטרקציות באילת",
    line: "ג'יפים, כוכבים, שייט ושנורקל",
    href: ATTRACTIONS_PATH,
    image: "/sochnim/dt-img/cccf6d5d9f0552.webp",
  },
  {
    key: "shore",
    mark: "0",
    unit: "גובה פני הים",
    title: "לינה באילת",
    line: "סוויטות ודירות לזוגות, למשפחות ולצוללים",
    href: LODGING_PATH,
    image: "/sochnim/dt-img/3b771cc254e694.webp",
  },
  {
    key: "dive",
    mark: "-",
    unit: "מתחת למים",
    title: "צלילה באילת",
    line: "היכרות, קורסים וצלילות מודרכות",
    href: DIVING_PATH,
    image: "/sochnim/img/18352823bfaafa.webp",
  },
];

function Icon({ d, size = 20 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

const PHONE = "M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z";
const ARROW = "M19 12H5M11 6l-6 6 6 6";
const SEARCH = "M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4";

function WhatsApp({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.04 2C6.58 2 2.15 6.4 2.15 11.83c0 1.74.46 3.44 1.32 4.94L2 22l5.39-1.41a10.1 10.1 0 004.65 1.12h.01c5.46 0 9.89-4.4 9.89-9.83C21.94 6.4 17.5 2 12.04 2zm5.76 13.94c-.24.68-1.4 1.3-1.94 1.38-.5.08-1.12.11-1.81-.11-.41-.14-.95-.31-1.63-.61-2.87-1.24-4.74-4.13-4.88-4.32-.14-.19-1.16-1.54-1.16-2.94s.73-2.08 1-2.37c.24-.27.64-.39.86-.39h.62c.2 0 .46-.07.72.55.27.66.93 2.28 1.01 2.45.08.17.14.37.03.59-.1.22-.16.36-.31.55-.16.19-.33.42-.47.56-.16.16-.32.33-.14.64.19.31.83 1.37 1.78 2.22 1.22 1.09 2.25 1.43 2.57 1.59.31.16.5.13.68-.08.19-.22.76-.88.96-1.18.2-.31.4-.25.68-.15.27.1 1.74.82 2.04.97.3.15.5.22.57.34.08.13.08.73-.16 1.41z" />
    </svg>
  );
}

function SectionHead({ title, children, href, cta, share }: { title: string; children: React.ReactNode; href: string; cta: string; share: string }) {
  return (
    <div className="s-head">
      <div className="s-copy">
        <h2>{title}</h2>
        <p>{children}</p>
      </div>
      <div className="s-act">
        <Link className="btn" href={href}>
          {cta}
          <Icon d={ARROW} size={18} />
        </Link>
        <ShareButton url={absolutePublicUrl(href)} title={share} />
      </div>
    </div>
  );
}

function FeatureCard({ item }: { item: Feature }) {
  return (
    <Link className="f-card" href={item.href}>
      <img src={item.image} alt="" loading="lazy" decoding="async" style={item.focus ? { objectPosition: item.focus } : undefined} />
      <span className="f-text">
        <strong>{item.name}</strong>
        <span>{item.line}</span>
      </span>
    </Link>
  );
}

function Suggestions() {
  return (
    <ul className="chips" aria-label="חיפושים נפוצים">
      {SUGGESTIONS.map(term => (
        <li key={term}>
          <Link href={`${PREVIEW_PATH}?q=${encodeURIComponent(term)}`}>{term}</Link>
        </li>
      ))}
    </ul>
  );
}

function Results({ search }: { search: HomeSearch }) {
  const { query, hits, total, tooShort } = search;
  if (!query) return null;
  const heading = tooShort ? "הקלידו לפחות שתי אותיות" : total ? `${total} תוצאות עבור ״${query}״` : `לא מצאנו תוצאות עבור ״${query}״`;
  return (
    <section className="results wrap" id="search-results" aria-live="polite">
      <div className="r-head">
        <h2>{heading}</h2>
        <Link href={PREVIEW_PATH}>ניקוי החיפוש</Link>
      </div>
      {hits.length > 0 ? (
        <>
          <ul>
            {hits.map(hit => (
              <li key={hit.id}>
                <Link href={hit.href}>
                  <strong>{hit.name}</strong>
                  <span>{hit.cat}</span>
                </Link>
              </li>
            ))}
          </ul>
          {total > hits.length ? <p>מוצגות {hits.length} התוצאות הקרובות ביותר. חיפוש מדויק יותר יצמצם את הרשימה.</p> : null}
        </>
      ) : !tooShort ? (
        <>
          <p>
            אפשר לנסות אחד מהחיפושים האלה, או לשאול אותנו <a href={WHATSAPP_HREF} target="_blank" rel="noopener noreferrer">בוואטסאפ</a>.
          </p>
          <Suggestions />
        </>
      ) : null}
    </section>
  );
}

export function FreshHome({ search, removed }: { search: HomeSearch; removed: ReadonlySet<string> }) {
  return (
    <div className={`fresh ${display.variable} ${body.variable}`}>
      <a className="skip" href="#main">דילוג לתוכן</a>
      <ScrollToResults query={search.query} />

      <header className="top">
        <div className="wrap top-in">
          <Link className="brand" href={PREVIEW_PATH}>
            <img src={HOME_LOGO_PATH} alt="" width={40} height={40} />
            <span>{HOME_NAME}</span>
          </Link>
          <nav className="links" aria-label="ניווט ראשי">
            <Link href={ATTRACTIONS_PATH}>אטרקציות</Link>
            <Link href={LODGING_PATH}>לינה</Link>
            <Link href={DIVING_PATH}>צלילה</Link>
          </nav>
          <div className="top-end">
            <Link className="quiet" href={AGENT_ENTRY_PATH}>כניסת סוכן</Link>
            <Link className="quiet" href={LOGIN_PATH}>התחברות</Link>
            <a className="call" href={PHONE_HREF}>
              <Icon d={PHONE} size={18} />
              <span dir="ltr">054-2444505</span>
            </a>
          </div>
        </div>
      </header>

      <main id="main">
        <section className="hero wrap">
          <div className="h-copy">
            <h1>
              אילת, מראש ההר <span>ועד השונית</span>
            </h1>
            <p>טיולי ג&apos;יפים, שייט, לינה וצלילה במקום אחד, עם צוות שנמצא כאן בחוף אלמוג ויותר מ־50 שנות ניסיון.</p>
            <form role="search" action={PREVIEW_PATH} method="get">
              <Icon d={SEARCH} size={22} />
              <input key={search.query} type="search" name="q" defaultValue={search.query} placeholder="מה בא לכם לעשות?" aria-label="חיפוש אטרקציות, צלילה ולינה באילת" enterKeyHint="search" />
              <button type="submit">חיפוש</button>
            </form>
            <Suggestions />
          </div>
          <div className="strata">
            {STRATA.map(level => (
              <Link key={level.key} className={`level l-${level.key}`} href={level.href}>
                <img src={level.image} alt="" fetchPriority={level.key === "desert" ? "high" : undefined} />
                <span className="lv-text">
                  <strong>{level.title}</strong>
                  <span>{level.line}</span>
                </span>
                <span className="lv-mark">
                  {level.mark === "-" ? null : <b dir="ltr">{level.mark}</b>}
                  <small>{level.unit}</small>
                </span>
              </Link>
            ))}
          </div>
        </section>

        <Results search={search} />

        <section className="desert" id="desert">
          <div className="wrap">
            <SectionHead title="למעלה, במדבר" href={DESERT_PATH} cta="כל טיולי המדבר" share="טיולי מדבר באילת">
              ג&apos;יפים, רייזרים ותצפיות כוכבים בהרי אילת ובערבה.
            </SectionHead>
            <div className="mosaic">
              {desertFeatures(removed).map(item => (
                <FeatureCard key={item.id} item={item} />
              ))}
            </div>
          </div>
        </section>

        <section className="shore" id="shore">
          <div className="wrap">
            <SectionHead title="על קו המים" href={MARINE_PATH} cta="כל האטרקציות הימיות" share="אטרקציות ימיות באילת">
              שייט, שנורקל וספורט ימי במפרץ.
            </SectionHead>
            <div className="trio">
              {shoreFeatures(removed).map(item => (
                <FeatureCard key={item.id} item={item} />
              ))}
            </div>
          </div>
        </section>

        <section className="stay" id="stay">
          <div className="wrap">
            <SectionHead title="איפה ישנים" href={LODGING_PATH} cta="כל מקומות הלינה" share="לינה באילת">
              סוויטות ודירות, מזוג ועד משפחה של עשרה. הזמינות והמחיר מופיעים במערכת ההזמנות.
            </SectionHead>
            <ul className="stays">
              {featuredStays().map(stay => (
                <li key={stay.id}>
                  <Link href={stay.href}>
                    <img src={stay.image} alt="" loading="lazy" decoding="async" />
                    <strong>{stay.name}</strong>
                    <span>{stay.guests}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="dive" id="dive">
          <div className="wrap">
            <SectionHead title="ומתחת למים" href={DIVING_PATH} cta="לאתר הצלילה" share="מועדון צלילה דיפ סיאם">
              מועדון הצלילה דיפ סיאם, בחוף אלמוג.
            </SectionHead>
            <div className="d-grid">
              <div className="intro">
                <img src="/deepsiam/img/8b87c5d0857027.webp" alt="מדריך צלילה וקבוצת צוללים מעל קרקעית חולית" loading="lazy" decoding="async" />
                <div className="i-body">
                  <h3>צלילה ראשונה? מתחילים בהיכרות</h3>
                  <p>בלי ניסיון ובלי רישיון. מדריך מלווה אתכם לאורך כל הצלילה.</p>
                  <dl>
                    {INTRO_DIVE_FACTS.map(fact => (
                      <div key={fact.label}>
                        <dt>{fact.label}</dt>
                        <dd>{fact.value}</dd>
                      </div>
                    ))}
                  </dl>
                  <Link className="btn sun" href={INTRO_DIVE_HREF}>
                    לצלילת היכרות
                    <Icon d={ARROW} size={18} />
                  </Link>
                </div>
              </div>
              <ul className="d-list">
                {DIVE_LINKS.map(link => (
                  <li key={link.href}>
                    <Link href={link.href}>
                      <span>
                        <strong>{link.name}</strong>
                        <small>{link.line}</small>
                      </span>
                      <Icon d={ARROW} />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </main>

      <footer className="floor">
        <div className="wrap">
          <div className="fl-talk">
            <h2>לא בטוחים מה מתאים? דברו איתנו</h2>
            <div className="fl-cta">
              <a className="btn sun" href={WHATSAPP_HREF} target="_blank" rel="noopener noreferrer">
                <WhatsApp />
                וואטסאפ
              </a>
              <a className="btn ghost" href={PHONE_HREF}>
                <Icon d={PHONE} size={18} />
                <span dir="ltr">054-2444505</span>
              </a>
            </div>
          </div>
          <div className="fl-base">
            <span>{HOME_NAME}, חוף אלמוג, אילת</span>
            <nav aria-label="קישורים נוספים">
              <Link href={ATTRACTIONS_PATH}>אטרקציות</Link>
              <Link href={LODGING_PATH}>לינה</Link>
              <Link href={DIVING_PATH}>צלילה</Link>
              <Link href={AGENT_ENTRY_PATH}>כניסת סוכן</Link>
              <Link href={LOGIN_PATH}>התחברות</Link>
            </nav>
          </div>
        </div>
      </footer>

      <DepthGauge />
      <div className="dock">
        <a href={PHONE_HREF}>
          <Icon d={PHONE} />
          שיחה
        </a>
        <a href={WHATSAPP_HREF} target="_blank" rel="noopener noreferrer">
          <WhatsApp />
          וואטסאפ
        </a>
      </div>
      <WelcomeChat defaultOpen={false} />
    </div>
  );
}
