import Link from "next/link";
import { Rubik } from "next/font/google";
import { AccessControls } from "@/components/agent/AgentCircle";
import { ATTRACTIONS_PATH, DIVING_PATH, PHONE_HREF, WHATSAPP_HREF } from "@/lib/homePage";
import {
  LODGING_CANONICAL,
  LODGING_FAQS,
  LODGING_NAME,
  centralParkStays,
  diverStays,
  extraPrivateStays,
  suites,
  type StayCard,
} from "@/lib/lodgingSite";
import { LodgeShare } from "./LodgeShare";
import { LodgePhoto } from "./LodgePhoto";
import { LivoBookButton, LivoPaidNotice } from "./LivoBooking";
import "./lodging.css";

const rubik = Rubik({
  subsets: ["hebrew", "latin"],
  weight: ["500", "600", "700"],
  display: "swap",
  variable: "--font-rubik",
});

function PhoneIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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

function HouseMark({ className }: { className?: string }) {
  return (
    <svg className={className} width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 10.5 12 4l8 6.5" />
      <path d="M6.5 9.8V20h11V9.8" />
      <path d="M10 20v-5.2h4V20" />
    </svg>
  );
}

export function LodgeChrome({ current }: { current?: string }) {
  return (
    <header className="lodge-nav">
      <Link className="lodge-brand" href="/lodging">
        <span className="lodge-mark" aria-hidden="true"><HouseMark /></span>
        <span className="lodge-brand-name">{LODGING_NAME}</span>
      </Link>
      <nav className="lodge-links" aria-label="ניווט">
        <Link href="/">ראשי</Link>
        <Link href={DIVING_PATH}>צלילה</Link>
        <Link href={ATTRACTIONS_PATH}>אטרקציות</Link>
        <Link className="on" href="/lodging">לינה</Link>
      </nav>
      <div className="lodge-end">
        <div className="lodge-social">
          <a className="ico" href={PHONE_HREF} aria-label="התקשר 054-244-4505" title="054-244-4505"><PhoneIcon /></a>
          <a className="ico wa" href={WHATSAPP_HREF} target="_blank" rel="noopener noreferrer" aria-label="וואטסאפ" title="וואטסאפ"><WhatsAppIcon /></a>
        </div>
        <div className="lodge-auth">
          <AccessControls tone="olive" />
        </div>
      </div>
      {current ? <span className="sr-only">{current}</span> : null}
    </header>
  );
}

function StayFigure({ stay, eager }: { stay: StayCard; eager?: boolean }) {
  const [main, ...rest] = stay.images;
  return (
    <div className="stay-photos">
      {main ? <LodgePhoto src={main} fallback={`${stay.name} באילת`} eager={eager} /> : <span className="stay-ph" />}
      {rest.length > 0 && (
        <div className="stay-thumbs">
          {rest.map(src => <LodgePhoto key={src} src={src} fallback={`${stay.name} באילת`} />)}
        </div>
      )}
    </div>
  );
}

function StayArticle({ stay, bookLabel, eager }: { stay: StayCard; bookLabel: string; eager?: boolean }) {
  return (
    <article className="stay" id={stay.anchor} data-testid="lodging-unit">
      <StayFigure stay={stay} eager={eager} />
      <div className="stay-body">
        <p className="stay-guests">{stay.guests}</p>
        <h3>{stay.name}</h3>
        <p className="stay-sum">{stay.summary}</p>
        {stay.bullets.length > 0 && (
          <ul className="stay-points">
            {stay.bullets.map(point => <li key={point}>{point}</li>)}
          </ul>
        )}
        {stay.priceLines.length > 0 && (
          <ul className="stay-prices">
            {stay.priceLines.map(line => (
              <li key={line.label}><span>{line.label}</span><b dir="ltr">{line.value}</b></li>
            ))}
          </ul>
        )}
        <p className="stay-note">{stay.priceNote}</p>
        <div className="stay-acts">
          {stay.buyHref ? (
            <a className="btn solid" href={stay.buyHref} target="_blank" rel="noopener noreferrer" data-testid="stay-book">{stay.buyLabel || bookLabel}</a>
          ) : null}
          {stay.detailHref ? <Link className="btn ghost" href={stay.detailHref}>לפרטי היחידה</Link> : null}
          {stay.clubHref ? <Link className="btn ghost" href={stay.clubHref}>עמוד היחידה במועדון</Link> : null}
        </div>
      </div>
    </article>
  );
}

export function LodgingHome({ prices = {} }: { prices?: Record<string, number> }) {
  const rooms = suites();
  const park = centralParkStays(prices);
  const divers = diverStays();
  const extra = extraPrivateStays();
  return (
    <div className={`lodge ${rubik.variable}`} dir="rtl">
      <LivoPaidNotice />
      <LodgeChrome />

      <section className="lodge-hero">
        <LodgeShare url={LODGING_CANONICAL} title={LODGING_NAME} />
        <p className="kicker"><HouseMark className="mast-ico" /> אתר הלינה</p>
        <h1>לינה באילת: דירות נופש, סוויטות ויחידות אירוח</h1>
        <p className="lead">
          באתר 18 אפשרויות לינה באילת: יחידות אירוח וסוויטות ברקפת ובאגס, חמש סוויטות בסנטרל פארק רזידנס, שבע דירות נופש, ושתי חבילות לינה לצוללים.
          סוויטת משפחה רקפת מתאימה עד 12 אורחים. ההזמנה אונליין נפתחת מכל כרטיס.
          לתיאום אפשר גם להתקשר ל־<a href={PHONE_HREF}>054-2444505</a>.
        </p>
        <div className="hero-acts">
          <a className="btn solid" href="#units">ליחידות האירוח</a>
        </div>
      </section>

      <main>
        <section className="band alt" id="units">
          <div className="wrap">
            <h2>יחידות אירוח וסוויטות באילת</h2>
            <p>סטודיו רקפת, סוויטת גארדן רקפת וסוויטת משפחה רקפת נמצאות במשעול רקפת 3. יחידת אגס נמצאת במערב 7. לכל יחידה עמוד פרטים. המחיר ללילה משתנה לפי התאריך ומופיע בקישור ההזמנה.</p>
            <div className="stays">
              {rooms.map((stay, i) => <StayArticle key={stay.id} stay={stay} bookLabel="הזמינו עכשיו" eager={i === 0} />)}
            </div>
          </div>
        </section>

        <section className="band" id="central-park">
          <div className="wrap">
            <h2>סנטרל פארק רזידנס – 5 סוויטות בגן בנימין 20</h2>
            <p>גן בנימין 20, אילת, מיקוד 8801428, מול שבעת הכוכבים. המחיר ללילה משתנה לפי התאריך ומופיע בקישור ההזמנה.</p>
            <div className="stays">
              {park.map(stay => (
                <article className="stay" id={stay.anchor} key={stay.id} data-testid="central-park-unit">
                  <StayFigure stay={stay} />
                  <div className="stay-body">
                    <p className="stay-guests">{stay.guests}</p>
                    <h3>{stay.name}</h3>
                    <p className="stay-sum">{stay.summary}</p>
                    {stay.bullets.length > 0 && (
                      <ul className="stay-points">
                        {stay.bullets.map(point => <li key={point}>{point}</li>)}
                      </ul>
                    )}
                    <p className="stay-note" data-testid="central-park-price">{stay.priceNote}</p>
                    <div className="stay-acts">
                      <LivoBookButton className="btn solid livo-book" unitId={stay.id} />
                      <Link className="btn ghost" href={stay.detailHref}>לפרטי היחידה</Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="band alt" id="private-apartments">
          <div className="wrap">
            <h2>דירות נופש באילת</h2>
            <p>שבע דירות נופש של דיפ תיירות מדבר: התמרים 13, גולף רזידנס 3, 5 ו-8 בגן בנימין 12, ואבני החושן 3, 38.3 ו-38.4. אבני החושן 38.3 ו-38.4 הן אותו סוג יחידה באותו בניין, עם מספר דירה שונה.</p>
            <div className="stays">
              {extra.map(stay => (
                <article className="stay" id={stay.anchor} key={stay.id} data-testid="lodging-unit">
                  <StayFigure stay={stay} />
                  <div className="stay-body">
                    <p className="stay-guests">{stay.guests}</p>
                    <h3>{stay.name}</h3>
                    <p className="stay-sum">{stay.summary}</p>
                    {stay.bullets.length > 0 && (
                      <ul className="stay-points">
                        {stay.bullets.map(point => <li key={point}>{point}</li>)}
                      </ul>
                    )}
                    <p className="stay-note">{stay.priceNote}</p>
                    <div className="stay-acts">
                      {stay.livoCode ? (
                        <LivoBookButton className="btn solid livo-book" unitId={stay.id} property={stay.livoCode} label={stay.buyLabel || "הזמן עכשיו"} />
                      ) : stay.buyHref ? (
                        <a className="btn solid" href={stay.buyHref} target="_blank" rel="noopener noreferrer" data-testid="stay-book">{stay.buyLabel || "הזמן עכשיו"}</a>
                      ) : null}
                      {stay.detailHref ? <Link className="btn ghost" href={stay.detailHref}>לפרטי היחידה</Link> : null}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="band" id="divers">
          <div className="wrap">
            <h2>לינה לצוללים וחניכי קורס צלילה באילת</h2>
            <p>לינת הצוללים נמצאת במשעול רקפת 3, אילת, ונפרדת מהיחידות הפרטיות. חבילת זהב: 196 ₪ ללילה, ובמהלך קורס צלילה 98 ₪ ללילה. חבילת חיסכון: 196 ₪ ללילה, ובמהלך קורס צלילה 149 ₪ ללילה. הרכישה נפתחת בקופה של המועדון.</p>
            <div className="stays">
              {divers.map(stay => <StayArticle key={stay.id} stay={stay} bookLabel="לרכישה" />)}
            </div>
          </div>
        </section>

        <section className="band alt" id="guide">
          <div className="wrap prose">
            <h2>למי מתאימה הלינה באילת</h2>
            <h3>לינה למשפחות באילת</h3>
            <p>סוויטת משפחה רקפת מתאימה למשפחות ולקבוצות, עד 12 אורחים, עם סלון ומבט למפרץ. סוויטת גארדן רקפת מתאימה עד 6 אורחים, עם גינה פרטית. לדירות גדולות יותר יש את גולף רזידנס 5 ו-8 ואת אבני החושן 3.</p>
            <h3>לינה לזוגות באילת</h3>
            <p>סטודיו רקפת מתאים לזוג ולקבוצה קטנה, עד 4 אורחים, עם חצר משותפת. יחידת אגס היא יחידה שקטה עד 3 אורחים במערב 7, עם חצר פרטית, כחמש דקות נסיעה מהים והטיילת.</p>
            <h3>דירות נופש וסוויטות באילת</h3>
            <p>מי שמחפש דירות נופש באילת, סוויטות או יחידות אירוח ימצא כאן 18 אפשרויות, לא מלון גדול. סוויטות סנטרל פארק רזידנס נמצאות בגן בנימין 20. חופשה באילת יכולה להתחיל בלינה ולהמשיך ל<Link href={DIVING_PATH}>צלילה באילת</Link> או ל<Link href={ATTRACTIONS_PATH}>אטרקציות באילת</Link>.</p>
            <h3>לינה לצוללים באילת</h3>
            <p>חניכי קורס צלילה וצוללים יכולים לבחור בלינת צוללים זהב או בלינת צוללים חיסכון. המחירון הוא 196 ₪ ללילה. במהלך קורס צלילה חבילת זהב היא 98 ₪ ללילה וחבילת חיסכון היא 149 ₪ ללילה.</p>
          </div>
        </section>

        <section className="band" id="faq">
          <div className="wrap">
            <h2>שאלות נפוצות על לינה באילת</h2>
            <div className="faqs">
              {LODGING_FAQS.map(faq => (
                <article key={faq.q}>
                  <h3>{faq.q}</h3>
                  <p>{faq.a}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      <nav className="cross" aria-label="אתרים נוספים">
        <Link href="/">אטרקציות באילת 360</Link>
        <Link href={DIVING_PATH}>מועדון צלילה דיפ סיאם</Link>
        <Link href={ATTRACTIONS_PATH}>אטרקציות באילת</Link>
      </nav>

      <footer className="lodge-foot">
        <span>לינה באילת</span>
        <span><a href={PHONE_HREF}>054-2444505</a></span>
        <span>אילת</span>
      </footer>
    </div>
  );
}
