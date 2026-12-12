import Link from "next/link";
import { Rubik } from "next/font/google";
import {
  AGENT_ENTRY_PATH,
  ATTRACTIONS_PATH,
  DIVING_PATH,
  HOME_HERO_PATH,
  HOME_LOGO_PATH,
  INSTAGRAM_HREF,
  LOGIN_PATH,
  PHONE_HREF,
  WHATSAPP_HREF,
  absolutePublicUrl,
  type HomeHit,
} from "@/lib/homePage";
import { ShareButton } from "./ShareButton";
import { ScrollToResults } from "./ScrollToResults";
import "./home.css";

const rubik = Rubik({
  subsets: ["hebrew", "latin"],
  weight: ["500", "600", "700"],
  display: "swap",
  variable: "--font-rubik",
});

function PhoneIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z" />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="4" width="16" height="16" rx="5" />
      <circle cx="12" cy="12" r="3.5" />
      <circle cx="17.2" cy="6.8" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

function WhatsAppIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20.5a8.5 8.5 0 01-4.1-1l-3.4.9.9-3.3A8.5 8.5 0 1112 20.5z" />
      <path d="M9.2 10.4c.3 1.8 2 3.4 3.7 3.8" />
    </svg>
  );
}

function CatalogCard({ href, shareTitle, children }: { href: string; shareTitle: string; children: React.ReactNode }) {
  return (
    <article className="card">
      <Link className="card-link" href={href}>
        {children}
      </Link>
      <ShareButton url={absolutePublicUrl(href)} title={shareTitle} />
    </article>
  );
}

function DiveIcon() {
  return (
    <svg className="ic" viewBox="0 0 56 56" fill="none" stroke="#3B626E" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="6" y="16" width="38" height="24" rx="10" fill="#E3F5F4" />
      <rect x="13" y="21" width="24" height="14" rx="6" fill="#fff" />
      <path d="M25 35v3.5" />
      <path d="M44 22c5 0 6 3 6 8v13" />
      <path d="M50 43c0 3-2 5-4.5 5" />
    </svg>
  );
}

function AttractionIcon() {
  return (
    <svg className="ic" viewBox="0 0 56 56" fill="none" stroke="#3B626E" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 38l13-18 9 12 6-8 20 14z" fill="#E3F5F4" />
      <circle cx="43" cy="14" r="4" />
      <path d="M4 45c4 0 4-3 8-3s4 3 8 3 4-3 8-3 4 3 8 3 4-3 8-3 4 3 4 3" />
    </svg>
  );
}

function Results({ query, hits, total, tooShort }: { query: string; hits: HomeHit[]; total: number; tooShort: boolean }) {
  if (!query) return null;
  const heading = tooShort
    ? "הקלידו לפחות שתי אותיות"
    : total
      ? total > hits.length
        ? `נמצאו ${total} תוצאות · מוצגות ${hits.length}`
        : `נמצאו ${total} תוצאות`
      : "לא נמצאו תוצאות";
  return (
    <section className="results" id="search-results" aria-live="polite">
      <h2>{heading}</h2>
      {hits.length > 0 ? (
        <ul>
          {hits.map(hit => (
            <li key={hit.id}>
              <Link href={hit.href}>
                <span className="rn">{hit.name}</span>
                <span className="rc">{hit.cat}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : !tooShort ? (
        <p className="empty">
          אפשר לעיין ב<Link href={DIVING_PATH}>צלילה באילת</Link> או ב<Link href={ATTRACTIONS_PATH}>אטרקציות באילת</Link>.
        </p>
      ) : null}
    </section>
  );
}

export function EilatHome({ query, hits, total, tooShort }: { query: string; hits: HomeHit[]; total: number; tooShort: boolean }) {
  return (
    <div className={`eilat360 ${rubik.variable}`}>
      <link rel="preload" as="image" href={HOME_HERO_PATH} fetchPriority="high" />
      <ScrollToResults query={query} />
      <header className="nav">
        <Link className="brand" href="/">
          <img className="logo360" src={HOME_LOGO_PATH} alt="לוגו אילת 360" width={44} height={44} />
          <h1 className="brand-name">אטרקציות באילת 360</h1>
        </Link>
        <nav className="links" aria-label="ניווט ראשי">
          <Link className="on" href="/">ראשי</Link>
          <Link href={DIVING_PATH}>צלילה</Link>
          <Link href={ATTRACTIONS_PATH}>אטרקציות</Link>
          <a href={PHONE_HREF}>צור קשר</a>
        </nav>
        <div className="nav-end">
          <div className="social">
            <a className="ico" href={PHONE_HREF} aria-label="התקשר 054-244-4505" title="054-244-4505">
              <PhoneIcon />
            </a>
            <a className="ico" href={INSTAGRAM_HREF} target="_blank" rel="noopener noreferrer" aria-label="אינסטגרם" title="אינסטגרם">
              <InstagramIcon />
            </a>
            <a className="ico" href={WHATSAPP_HREF} target="_blank" rel="noopener noreferrer" aria-label="וואטסאפ" title="וואטסאפ">
              <WhatsAppIcon />
            </a>
          </div>
          <div className="auth-pair">
            <Link className="pill auth" href={AGENT_ENTRY_PATH}>כניסת סוכן</Link>
            <Link className="pill auth" href={LOGIN_PATH}>התחברות</Link>
          </div>
        </div>
      </header>
      <section className="hero">
        <div className="ctas">
          <Link className="pill cta tq" href={DIVING_PATH}>צלילה באילת</Link>
          <Link className="pill cta dk" href={ATTRACTIONS_PATH}>אטרקציות באילת</Link>
        </div>
        <form className="hero-search" role="search" action="/" method="get">
          <svg className="hs-ic" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#3B626E" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <input key={query} type="search" name="q" defaultValue={query} placeholder="חפשו אטרקציה או חוויה באילת..." aria-label="חיפוש אטרקציות וצלילה באילת" />
          <button type="submit" className="hs-btn">חיפוש</button>
        </form>
      </section>
      <main className="cards">
        <CatalogCard href={DIVING_PATH} shareTitle="מועדון צלילה דיפ סיאם">
          <DiveIcon />
          <h3>מועדון צלילה דיפ סיאם</h3>
          <ul className="kw">
            <li>צלילת היכרות באילת</li>
            <li>קורס צלילה באילת</li>
            <li>צלילה מודרכת</li>
            <li>צלילת רענון</li>
            <li>השכרת ציוד צלילה</li>
            <li>שנורקלינג באילת</li>
          </ul>
          <span className="more">למידע נוסף</span>
        </CatalogCard>
        <CatalogCard href={ATTRACTIONS_PATH} shareTitle="אטרקציות באילת">
          <AttractionIcon />
          <h3>אטרקציות באילת</h3>
          <ul className="kw">
            <li>טיול ג&apos;יפים באילת</li>
            <li>ספורט ימי באילת</li>
            <li>שייט ביאכטה</li>
            <li>אופנוע ים</li>
            <li>אטרקציות למשפחה</li>
            <li>יום גיבוש באילת</li>
          </ul>
          <span className="more">למידע נוסף</span>
        </CatalogCard>
      </main>
      <Results query={query} hits={hits} total={total} tooShort={tooShort} />
      <div className="contact">
        <span className="cn">אטרקציות באילת 360</span>
        <i>·</i>
        <span><a href={PHONE_HREF}>054-2444505</a></span>
        <i>·</i>
        <span>חוף אלמוג, אילת</span>
        <i>·</i>
        <span>מעל 50 שנות ניסיון</span>
      </div>
    </div>
  );
}
