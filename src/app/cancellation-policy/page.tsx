import type { Metadata } from "next";
import Link from "next/link";
import { Rubik } from "next/font/google";
import { SITE_ORIGIN } from "@/lib/agentsSeo";
import { homeOgImage } from "@/lib/defaultOg";
import { ATTRACTIONS_PATH, DIVING_PATH, LODGING_PATH, PHONE_HREF } from "@/lib/homePage";
import "./cancellation.css";

const rubik = Rubik({
  subsets: ["hebrew", "latin"],
  weight: ["500", "600", "700"],
  display: "swap",
  variable: "--font-rubik",
});

const CANCELLATION_PATH = "/cancellation-policy";
const CANCELLATION_CANONICAL = `${SITE_ORIGIN}${CANCELLATION_PATH}`;
const CANCELLATION_TITLE = "תנאי ביטול";
const CANCELLATION_DESCRIPTION =
  "תנאי ביטול לדיפ סיאם ולינה באילת: קורסים, צלילות, רקפת ואגס, ולינה דרך ליבו. ביטול בטלפון 054-2444505.";

export const metadata: Metadata = {
  applicationName: "Deep Siam",
  title: { absolute: CANCELLATION_TITLE },
  description: CANCELLATION_DESCRIPTION,
  robots: { index: true, follow: true },
  alternates: { canonical: CANCELLATION_CANONICAL },
  openGraph: {
    type: "website",
    url: CANCELLATION_CANONICAL,
    siteName: "Deep Siam",
    locale: "he_IL",
    title: { absolute: CANCELLATION_TITLE },
    description: CANCELLATION_DESCRIPTION,
    images: [homeOgImage],
  },
  twitter: {
    card: "summary_large_image",
    title: { absolute: CANCELLATION_TITLE },
    description: CANCELLATION_DESCRIPTION,
    images: [homeOgImage],
  },
};

function PhoneIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z" />
    </svg>
  );
}

export default function CancellationPolicyPage() {
  return (
    <div className={`cancel-policy ${rubik.variable}`} dir="rtl" lang="he">
      <header className="cancel-nav">
        <Link className="cancel-brand" href="/">
          <span className="cancel-mark" aria-hidden="true">
            <PhoneIcon />
          </span>
          <span className="cancel-brand-name">תנאי ביטול</span>
        </Link>
        <nav className="cancel-links" aria-label="ניווט">
          <Link href="/">ראשי</Link>
          <Link href={DIVING_PATH}>צלילה</Link>
          <Link href={ATTRACTIONS_PATH}>אטרקציות</Link>
          <Link href={LODGING_PATH}>לינה</Link>
        </nav>
        <div className="cancel-end">
          <a className="ico" href={PHONE_HREF} aria-label="התקשר 054-2444505" title="054-2444505">
            <PhoneIcon />
          </a>
        </div>
      </header>

      <section className="cancel-hero">
        <p className="kicker">דיפ סיאם ולינה באילת</p>
        <h1>תנאי ביטול – דיפ סיאם ולינה באילת</h1>
        <p className="lead">
          איך מבטלים: בטלפון <a href={PHONE_HREF}>054-2444505</a>. יחידות שהוזמנו דרך ליבו מבטלים דרך ליבו.
        </p>
      </section>

      <main className="cancel-main">
        <section className="cancel-section">
          <h2>קורסים, צלילות מודרכות, רענונים וצלילות היכרות</h2>
          <ul>
            <li>ביטול או שינוי ללא תשלום עד יום לפני הפעילות, בהודעה טלפונית.</li>
            <li>אי הגעה ללא הודעה מוקדמת – חיוב מלא.</li>
            <li>הפסקת קורס מכל סיבה – אפשר לקבל טופס השלמה לקורס במועד אחר.</li>
            <li>אין זיכוי על לינה שהוזמנה בחבילת קורס.</li>
            <li>צלילת היכרות במסגרת מאוחדת: ביטול עד יומיים לפני הפעילות (כרטיס אשראי לביטחון בלבד).</li>
            <li>סדנת צילום: במזג אוויר לא מתאים נקבע מועד חלופי ללא עלות.</li>
          </ul>
        </section>

        <section className="cancel-section">
          <h2>לינה – רקפת ואגס (סטודיו רקפת, סוויטת גארדן, סוויטת משפחה, יחידת אגס)</h2>
          <ul>
            <li>ביטול עד שבוע לפני ההגעה – ללא חיוב.</li>
            <li>בחגים ובעונות שיא: עד 10 ימים לפני ההגעה – ללא חיוב.</li>
            <li>ביטול עד שלושה ימים לפני ההגעה – חיוב 50% מעלות השהייה.</li>
            <li>ביטול בשלושת הימים שלפני ההגעה – חיוב מלא.</li>
            <li>התנאים חלים בכל מקרה, גם בבידוד או מחלה.</li>
          </ul>
        </section>

        <section className="cancel-section">
          <h2>לינה דרך ליבו</h2>
          <ul>
            <li>{"סנטרל פארק: ביטול חינם עד 7 ימים לפני הצ'ק-אין, אחר כך החזר של 50%."}</li>
            <li>{"הדירות הפרטיות (גולף רזידנס, אבני החושן, התמרים, שוהם 28, ים סוף): ביטול חינם עד 5 ימים לפני הצ'ק-אין, אחר כך ללא החזר."}</li>
            <li>אי הגעה ללא הודעה – ללא החזר.</li>
            <li>את הביטול עושים דרך ליבו בלבד.</li>
          </ul>
        </section>
      </main>

      <nav className="cancel-cross" aria-label="אתרים נוספים">
        <Link href="/">אטרקציות באילת 360</Link>
        <Link href={DIVING_PATH}>מועדון צלילה דיפ סיאם</Link>
        <Link href={ATTRACTIONS_PATH}>אטרקציות באילת</Link>
        <Link href={LODGING_PATH}>לינה באילת</Link>
      </nav>
      <footer className="cancel-foot">
        <span>תנאי ביטול · דיפ סיאם</span>
        <span>
          <a href={PHONE_HREF}>054-2444505</a>
        </span>
        <span>חוף אלמוג, אילת</span>
      </footer>
    </div>
  );
}
