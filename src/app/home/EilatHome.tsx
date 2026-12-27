import Link from "next/link";
import { Rubik } from "next/font/google";
import {
  AGENT_ENTRY_PATH,
  ATTRACTIONS_PATH,
  DIVING_PATH,
  LODGING_PATH,
  HOME_HERO_PATH,
  HOME_LOGO_PATH,
  LOGIN_PATH,
  PHONE_HREF,
  WHATSAPP_HREF,
  absolutePublicUrl,
  type HomeHit,
} from "@/lib/homePage";
import { ShareButton } from "./ShareButton";
import { ScrollToResults } from "./ScrollToResults";
import { WelcomeChat } from "./WelcomeChat";
import SiteThemeToggle from "@/components/theme/SiteThemeToggle";
import "./home.css";

const GEAR_PATH = "/diving-equipment";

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

function WhatsAppIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#fff" d="M12.04 2C6.58 2 2.15 6.4 2.15 11.83c0 1.74.46 3.44 1.32 4.94L2 22l5.39-1.41a10.1 10.1 0 004.65 1.12h.01c5.46 0 9.89-4.4 9.89-9.83C21.94 6.4 17.5 2 12.04 2zm5.76 13.94c-.24.68-1.4 1.3-1.94 1.38-.5.08-1.12.11-1.81-.11-.41-.14-.95-.31-1.63-.61-2.87-1.24-4.74-4.13-4.88-4.32-.14-.19-1.16-1.54-1.16-2.94s.73-2.08 1-2.37c.24-.27.64-.39.86-.39h.62c.2 0 .46-.07.72.55.27.66.93 2.28 1.01 2.45.08.17.14.37.03.59-.1.22-.16.36-.31.55-.16.19-.33.42-.47.56-.16.16-.32.33-.14.64.19.31.83 1.37 1.78 2.22 1.22 1.09 2.25 1.43 2.57 1.59.31.16.5.13.68-.08.19-.22.76-.88.96-1.18.2-.31.4-.25.68-.15.27.1 1.74.82 2.04.97.3.15.5.22.57.34.08.13.08.73-.16 1.41z" />
    </svg>
  );
}

function WavesIcon() {
  return (
    <svg className="mast-ico" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 15c1.8 0 2.2-2 4-2s2.2 2 4 2 2.2-2 4-2 2.2 2 4 2 2.2-2 4-2" />
      <path d="M2 19c1.8 0 2.2-2 4-2s2.2 2 4 2 2.2-2 4-2 2.2 2 4 2 2.2-2 4-2" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg className="mast-ico" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4 17 7M7 17l-1.6 1.6" />
    </svg>
  );
}

function HouseIcon() {
  return (
    <svg className="mast-ico" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 10.5 12 4l8 6.5" />
      <path d="M6.5 9.8V20h11V9.8" />
      <path d="M10 20v-5.2h4V20" />
    </svg>
  );
}

function MaskIcon() {
  return (
    <svg className="mast-ico" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 9.5c0-1.4 1-2.5 2.4-2.5h13.2C20 7 21 8.1 21 9.5v2.2c0 2.9-2.2 4.8-4.8 4.8h-1.4c-1.2 0-1.9-.6-2.8-1.6-.9 1-1.6 1.6-2.8 1.6H7.8C5.2 16.5 3 14.6 3 11.7V9.5Z" />
      <path d="M18.5 7V4.5a1.5 1.5 0 0 1 3 0V14" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg className="more-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19 12H5" />
      <path d="M11 6l-6 6 6 6" />
    </svg>
  );
}

function CatalogCard({ href, shareTitle, tone, children }: { href: string; shareTitle: string; tone: "sea" | "sand" | "olive" | "gear"; children: React.ReactNode }) {
  return (
    <article className={`card card-${tone}`}>
      <Link className="card-link" href={href}>
        {children}
      </Link>
      <ShareButton url={absolutePublicUrl(href)} title={shareTitle} />
    </article>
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
          אפשר לעיין ב<Link href={DIVING_PATH}>צלילה באילת</Link>, ב<Link href={ATTRACTIONS_PATH}>אטרקציות באילת</Link> או ב<Link href={LODGING_PATH}>לינה באילת</Link>.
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
          <Link href={LODGING_PATH}>לינה</Link>
          <Link href={GEAR_PATH}>ציוד צלילה</Link>
          <a href={PHONE_HREF}>צור קשר</a>
        </nav>
        <div className="nav-end">
          <SiteThemeToggle variant="inline" />
          <div className="social">
            <a className="ico" href={PHONE_HREF} aria-label="התקשר 054-244-4505" title="054-244-4505">
              <PhoneIcon />
            </a>
            <a className="ico wa" href={WHATSAPP_HREF} target="_blank" rel="noopener noreferrer" aria-label="וואטסאפ" title="וואטסאפ">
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
          <Link className="pill cta ol" href={LODGING_PATH}>לינה באילת</Link>
          <Link className="pill cta gr" href={GEAR_PATH}>ציוד צלילה</Link>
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
        <CatalogCard href={DIVING_PATH} shareTitle="מועדון צלילה דיפ סיאם" tone="sea">
          <div className="card-mast">
            <span className="card-kicker"><WavesIcon />אתר הצלילה</span>
            <svg className="card-wave" viewBox="0 0 400 24" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0 14c30 10 60 10 90 0s60-10 90 0 60 10 90 0 60-10 90 0 30 6 40 6V24H0Z" fill="currentColor" />
            </svg>
          </div>
          <div className="card-body">
            <span className="logo-plate">
              <img className="logo" src="/images/logo-deepsiam.svg" alt="Deep Siam" width={280} height={80} />
            </span>
            <h3>מועדון צלילה דיפ סיאם</h3>
            <ul className="kw">
              <li>צלילת היכרות באילת</li>
              <li>קורס צלילה באילת</li>
              <li>צלילה מודרכת</li>
              <li>צלילת רענון</li>
              <li>השכרת ציוד צלילה</li>
              <li>שנורקלינג באילת</li>
            </ul>
            <span className="more">כניסה לאתר הצלילה<ArrowIcon /></span>
          </div>
        </CatalogCard>
        <CatalogCard href={ATTRACTIONS_PATH} shareTitle="אטרקציות באילת" tone="sand">
          <div className="card-mast">
            <span className="card-kicker"><SunIcon />אתר האטרקציות</span>
            <svg className="card-wave" viewBox="0 0 400 24" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0 18C48 6 96 22 160 14c72-8 120 10 168 4 28-2 48 2 72 0v6H0Z" fill="currentColor" />
            </svg>
          </div>
          <div className="card-body">
            <span className="logo-plate">
              <img className="logo" src="/sochnim/deep-tours-logo.svg" alt="דיפ תיירות מדבר וים" width={209} height={116} />
            </span>
            <h3>אטרקציות באילת</h3>
            <ul className="kw">
              <li>טיול ג&apos;יפים באילת</li>
              <li>ספורט ימי באילת</li>
              <li>שייט ביאכטה</li>
              <li>אופנוע ים</li>
              <li>אטרקציות למשפחה</li>
              <li>יום גיבוש באילת</li>
            </ul>
            <span className="more">כניסה לאתר האטרקציות<ArrowIcon /></span>
          </div>
        </CatalogCard>
        <CatalogCard href={LODGING_PATH} shareTitle="לינה באילת" tone="olive">
          <div className="card-mast">
            <span className="card-kicker"><HouseIcon />אתר הלינה</span>
            <svg className="card-wave" viewBox="0 0 400 24" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0 16c50 8 90-8 150-2s110 10 160 2 60-8 90 0v8H0Z" fill="currentColor" />
            </svg>
          </div>
          <div className="card-body">
            <span className="logo-plate">
              <img className="logo" src="/sochnim/deep-tours-logo.svg" alt="דיפ תיירות מדבר וים" width={209} height={116} />
            </span>
            <h3>לינה באילת</h3>
            <ul className="kw">
              <li>יחידות אירוח באילת</li>
              <li>סוויטות למשפחות</li>
              <li>לינה לזוגות באילת</li>
              <li>לינה לצוללים</li>
              <li>הזמנת לינה אונליין</li>
              <li>חופשה באילת</li>
            </ul>
            <span className="more">כניסה לאתר הלינה<ArrowIcon /></span>
          </div>
        </CatalogCard>
        <CatalogCard href={GEAR_PATH} shareTitle="ציוד צלילה" tone="gear">
          <div className="card-mast">
            <span className="card-kicker"><MaskIcon />חנות ציוד צלילה</span>
            <svg className="card-wave" viewBox="0 0 400 24" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0 12c40 12 80 12 120 0s80-12 120 0 80 12 120 0 30-4 40-4v16H0Z" fill="currentColor" />
            </svg>
          </div>
          <div className="card-body">
            <span className="logo-plate">
              <img className="logo" src="/images/logo-deepsiam.svg" alt="Deep Siam" width={280} height={80} />
            </span>
            <h3>ציוד צלילה</h3>
            <ul className="kw">
              <li>מסכות צלילה ושנורקלים</li>
              <li>סנפירים</li>
              <li>חליפות צלילה</li>
              <li>מאזני ציפה</li>
              <li>ווסתים ומחשבי צלילה</li>
              <li>השכרת ציוד צלילה</li>
            </ul>
            <span className="more">לציוד הצלילה<ArrowIcon /></span>
          </div>
        </CatalogCard>
      </main>
      <Results query={query} hits={hits} total={total} tooShort={tooShort} />
      <div className="contact">
        <span className="cn">אטרקציות באילת 360</span>
        <i>·</i>
        <span><a href={PHONE_HREF}>054-2444505</a></span>
        <i>·</i>
        <span><Link href={LODGING_PATH}>לינה באילת</Link></span>
        <i>·</i>
        <span>חוף אלמוג, אילת</span>
        <i>·</i>
        <span>מעל 50 שנות ניסיון</span>
      </div>
      <WelcomeChat shared />
    </div>
  );
}
