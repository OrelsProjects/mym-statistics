import type { Metadata } from "next";
import Link from "next/link";
import { Rubik } from "next/font/google";
import { SITE_ORIGIN } from "@/lib/agentsSeo";
import { homeOgImage } from "@/lib/defaultOg";
import { ATTRACTIONS_PATH, DIVING_PATH, LODGING_PATH, PHONE_HREF } from "@/lib/homePage";
import {
  companyDailyAttractions,
  otherCatalogAttractions,
  thirdPartyAttractions,
} from "@/lib/cancellationPolicy";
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
  "תנאי ביטול ושינוי מועד לדיפ תיירות מדבר וים, אטרקציות באילת ולינה. ביטול בטלפון 054-2444505.";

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

const TOC = [
  ["how", "איך מבטלים"],
  ["private", "לקוחות פרטיים"],
  ["attractions", "אטרקציות באילת"],
  ["groups", "קבוצות"],
  ["conditions", "איחור, מזג אוויר וכשירות"],
  ["lodging", "לינה"],
  ["refund", "החזר כספי"],
] as const;

function PhoneIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z" />
    </svg>
  );
}

function Names({ items }: { items: { name: string; path: string }[] }) {
  return (
    <ul className="cancel-names">
      {items.map(item => (
        <li key={item.path}>{item.name}</li>
      ))}
    </ul>
  );
}

export default function CancellationPolicyPage() {
  const companyDaily = companyDailyAttractions();
  const thirdParty = thirdPartyAttractions();
  const other = otherCatalogAttractions();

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
        <p className="kicker">דיפ תיירות מדבר וים בע״מ</p>
        <h1>מדיניות ביטולים ושינויים</h1>
        <p className="lead">
          צלילות, קורסי צלילה, שנירקול, ספורט ימי, טיולי ג׳יפים ומדבר, אטרקציות באילת, קבוצות ולינה.
          לביטול: <a href={PHONE_HREF}>054-2444505</a>, איציק זילברמן.
        </p>
      </section>

      <nav className="cancel-toc" aria-label="תוכן העמוד">
        {TOC.map(([id, label]) => (
          <a key={id} href={`#${id}`}>{label}</a>
        ))}
      </nav>

      <main className="cancel-main">
        <section className="cancel-section" id="how">
          <h2>איך מבטלים ומתי ההודעה נכנסת לתוקף</h2>
          <p>
            הודעת ביטול או בקשה לשינוי מועד אפשר למסור בטלפון או בעל פה אצל איציק זילברמן, <a href={PHONE_HREF}>054-2444505</a>,
            או בעל פה בדלפק המועדון: חוף אלמוג, סמטת טורקיז 2, אילת.
            אפשר גם בדוא״ל <a href="mailto:i0542444505@gmail.com">i0542444505@gmail.com</a>,
            בטופס יצירת הקשר באתר deepsiam.co.il, או בדואר רשום לכתובת המועדון באילת.
          </p>
          <p>
            בהודעה יש לציין שם מלא, מספר ת.ז. או ח.פ., פרטי ההזמנה ותאריך הפעילות.
            המועד הקובע הוא מועד קבלת ההודעה בפועל בחברה.
            הודעה שהתקבלה ביום שישי אחרי 14:00, בשבת או בחג נחשבת כאילו התקבלה ביום העסקים הראשון שלאחר מכן, בכפוף לחוק הגנת הצרכן ללקוחות פרטיים.
            מומלץ לשמור אישור על שליחת ההודעה.
          </p>
          <p>יחידות שהוזמנו דרך ליבו מבטלים דרך ליבו.</p>
        </section>

        <section className="cancel-section" id="private">
          <h2>לקוחות פרטיים</h2>
          <p>הסעיף חל על הזמנה לשימוש אישי, ביתי או משפחתי, לפי חוק הגנת הצרכן.</p>
          <ul>
            <li>בעסקת מכר מרחוק באתר או בטלפון אפשר לבטל בתוך 14 ימים ממועד העסקה או מקבלת מסמך פרטי העסקה, לפי המאוחר, ובלבד שנותרו יותר מ-7 ימים שאינם ימי מנוחה עד הפעילות. דמי הביטול לא יעלו על 5% ממחיר העסקה או 100 ₪, לפי הנמוך. אין דמי ביטול אם הביטול נובע מפגם, אי-התאמה או הפרה מצד החברה.</li>
            <li>אדם עם מוגבלות, אזרח ותיק מגיל 65 ומעלה ועולה חדש: בעסקת מכר מרחוק שכללה שיחה עם נציג, בטלפון או בצ׳אט, זכות הביטול היא 4 חודשים, באותם תנאים של יותר מ-7 ימים שאינם ימי מנוחה ובאותה תקרה של 5% או 100 ₪, בכפוף לתעודה רשמית לפי דרישת החברה.</li>
            <li>רכישה פיזית בבית העסק כפופה לתקנות הגנת הצרכן: לשירותי נופש ובילוי בתוך 14 ימים מיום העסקה, ובתנאי שנותרו לפחות 14 ימים שאינם ימי מנוחה לפני השירות, בתקרת 5% או 100 ₪, או לתנאים המקלים בטבלה, לפי המיטיב עם הצרכן.</li>
          </ul>

          <h3>פעילויות יומיות</h3>
          <p>צלילות היכרות, צלילות מודרכות, רענון, שנירקול, ספורט ימי, טורנדו, אבובים, טיולי ג׳יפים ומדבר.</p>
          <div className="cancel-table-wrap">
            <table className="cancel-table">
              <thead>
                <tr>
                  <th>מועד ההודעה</th>
                  <th>דמי ביטול / החזר</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td data-label="מועד ההודעה">מעל 48 שעות לפני הפעילות</td>
                  <td data-label="דמי ביטול / החזר">ללא דמי ביטול, החזר מלא</td>
                </tr>
                <tr>
                  <td data-label="מועד ההודעה">בין 24 ל-48 שעות לפני הפעילות</td>
                  <td data-label="דמי ביטול / החזר">50% ממחיר ההזמנה, או שינוי מועד אחד ללא עלות בכפוף לזמינות</td>
                </tr>
                <tr>
                  <td data-label="מועד ההודעה">פחות מ-24 שעות לפני הפעילות או אי-הגעה</td>
                  <td data-label="דמי ביטול / החזר">100% ממחיר ההזמנה, ללא החזר</td>
                </tr>
              </tbody>
            </table>
          </div>

          <h3>קורסי צלילה</h3>
          <div className="cancel-table-wrap">
            <table className="cancel-table">
              <thead>
                <tr>
                  <th>מועד ההודעה</th>
                  <th>דמי ביטול / החזר</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td data-label="מועד ההודעה">בתוך חלון הזכות בחוק, ומעל 7 ימי עסקים לפני הפתיחה</td>
                  <td data-label="דמי ביטול / החזר">עד 5% ממחיר הקורס או 100 ₪, הנמוך מביניהם</td>
                </tr>
                <tr>
                  <td data-label="מועד ההודעה">מעל 7 ימי עסקים לפני הפתיחה, מחוץ לחלון החוקי</td>
                  <td data-label="דמי ביטול / החזר">200 ₪ דמי רישום וטיפול, או דחייה חד-פעמית ללא עלות</td>
                </tr>
                <tr>
                  <td data-label="מועד ההודעה">בין 3 ל-7 ימים לפני פתיחת הקורס</td>
                  <td data-label="דמי ביטול / החזר">50% ממחיר הקורס, או דחייה חד-פעמית ללא עלות בכפוף לזמינות</td>
                </tr>
                <tr>
                  <td data-label="מועד ההודעה">פחות מ-72 שעות לפני הפתיחה או אי-הגעה</td>
                  <td data-label="דמי ביטול / החזר">100% ממחיר הקורס, ללא החזר</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>
            קורס שכבר החל: לא יינתן החזר כספי על הפסקת השתתפות ביוזמת החניך אחרי תחילת הקורס, או עקב אי-עמידה בדרישות ההסמכה והבטיחות.
            במניעה רפואית מוכחת באישור רופא במהלך הקורס אפשר להשלים את יתרת הקורס במועד חלופי בתיאום מראש, בתוך 12 חודשים,
            או לקבל זיכוי יחסי על החלק שטרם בוצע, בניכוי עלויות רישום, חומרי לימוד וביטוח שכבר הונפקו.
          </p>
        </section>

        <section className="cancel-section" id="attractions">
          <h2>אטרקציות באילת</h2>
          <p>
            אטרקציות שהחברה מפעילה, ובהן ג׳יפים, מדבר, ספורט ימי ושנירקול, כפופות לטבלת הפעילויות היומיות.
            אטרקציה שמפעיל ספק צד ג׳ כפופה לתנאי אותו ספק, כמו בסעיף עלויות ספקי צד ג׳.
          </p>
          <h3>אטרקציות של החברה לפי טבלת הפעילויות היומיות</h3>
          <Names items={companyDaily} />
          <h3>אטרקציות שמופיעות באתר עם מפעיל או ספק אחר</h3>
          <p>טיולי אופניים במדבר מופיעים באתר בשיתוף אלוף האופניים ושגי סאפ וסייקלינג. אירועי בר החוף באחריות המסעדה. מסעדות באתר הן מסעדת ברביס, מסעדת עומרס ועומרס אקספרס.</p>
          <Names items={thirdParty} />
          <h3>שאר האטרקציות בקטלוג אטרקציות באילת</h3>
          <p>אם החברה מפעילה את האטרקציה, חלה טבלת הפעילויות היומיות. אם מפעיל אותה ספק צד ג׳, חלים תנאי הספק.</p>
          <Names items={other} />
        </section>

        <section className="cancel-section" id="groups">
          <h2>קבוצות, חברות, מוסדות, בתי ספר וסוכני נסיעות</h2>
          <p>
            הזמנה של חברה, ארגון, בית ספר, מוסד, ועד עובדים או סוכן נסיעות אינה עסקה צרכנית פרטית, אלא אם סוכם אחרת בכתב בהצעת המחיר.
            תנאי התשלום הרגילים: מקדמה של 25% באישור ההזמנה, ויתרה בשוטף + 15, אלא אם הוסכם אחרת.
          </p>
          <div className="cancel-table-wrap">
            <table className="cancel-table">
              <thead>
                <tr>
                  <th>מועד ההודעה</th>
                  <th>דמי ביטול</th>
                  <th>התחשבנות מול המקדמה</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td data-label="מועד ההודעה">מעל 21 ימים לפני הפעילות</td>
                  <td data-label="דמי ביטול">ללא דמי ביטול, 0%</td>
                  <td data-label="התחשבנות מול המקדמה">החזר מלא של המקדמה, בניכוי הוצאות צד ג׳ שאושרו מראש ואינן ניתנות לביטול</td>
                </tr>
                <tr>
                  <td data-label="מועד ההודעה">בין 14 ל-21 ימים לפני הפעילות</td>
                  <td data-label="דמי ביטול">25% משווי ההזמנה</td>
                  <td data-label="התחשבנות מול המקדמה">קיזוז המקדמה ששולמה, בלי חיוב נוסף, למעט עלויות ספקי צד ג׳</td>
                </tr>
                <tr>
                  <td data-label="מועד ההודעה">בין 7 ל-14 ימים לפני הפעילות</td>
                  <td data-label="דמי ביטול">50% משווי ההזמנה</td>
                  <td data-label="התחשבנות מול המקדמה">קיזוז המקדמה וחיוב יתרה של 25% משווי ההזמנה</td>
                </tr>
                <tr>
                  <td data-label="מועד ההודעה">פחות מ-7 ימים לפני הפעילות או אי-הגעה</td>
                  <td data-label="דמי ביטול">100% משווי ההזמנה</td>
                  <td data-label="התחשבנות מול המקדמה">קיזוז המקדמה וחיוב מלוא היתרה, 75%</td>
                </tr>
              </tbody>
            </table>
          </div>
          <ul>
            <li>עד 7 ימים לפני הפעילות אפשר להפחית עד 15% ממספר המשתתפים בלי חיוב, בכפוף למינימום שבהצעה. בין 48 שעות ל-7 ימים אפשר להפחית עד 10% בלי חיוב, בכפוף למדיניות ספקי צד ג׳. פחות מ-48 שעות: חיוב מלא לפי מספר המשתתפים המאושר, בלי החזר על מי שלא הגיע.</li>
            <li>עלויות ספקי צד ג׳, כמו ארוחות, אוטובוסים, לינה ואתרים חיצוניים, שאינן ניתנות לביטול או להחזר, או דמי הביטול שהספקים גובים בפועל, חלות במלואן על המזמין בכל ביטול, דחייה או צמצום.</li>
          </ul>
        </section>

        <section className="cancel-section" id="conditions">
          <h2>איחורים, מזג אוויר, כשירות רפואית ושינוי מועד</h2>
          <ul>
            <li>יש להגיע לנקודת המפגש במועד שנקבע. לצלילה ולקורסים מגיעים לפחות 30 דקות מראש לרישום, טפסים והתאמת ציוד. איחור של מעל 15 דקות, או הגעה אחרי יציאת הקבוצה, כלי השיט או הג׳יפים בלי תיאום מראש, עלולים למנוע השתתפות וייחשבו אי-הגעה: חיוב 100%, ללא החזר.</li>
            <li>קיום הפעילות כפוף לים ולמזג אוויר בטוחים, להיעדר התרעת שיטפון במדבר, להנחיות רשות הצלילה, רשות הטבע והגנים, משטרת ישראל ופיקוד העורף, ולשיקול הדעת הבטיחותי של המדריך או הסקיפר. אם הפעילות בוטלה לפני תחילתה בגלל תנאים אלה או ביוזמת החברה, הלקוח בוחר בין שינוי מועד ללא עלות, שובר זיכוי מלא, או החזר כספי מלא בלי דמי ביטול. אם פעילות מרובת רכיבים הופסקה באמצע מטעמי בטיחות, יינתן זיכוי או החזר יחסי על החלק שטרם בוצע. החברה אינה אחראית להוצאות עקיפות, כמו טיסות או לינה שלא הוזמנו דרכה.</li>
            <li>השתתפות בצלילה או בקורס מותנית לפי חוק בהצהרת בריאות תקינה. מי שמסמן כן באחת משאלות השאלון, משתתף מעל גיל 45 בקורס, או כל מקרה שתקנות רשות הצלילה מחייבות, צריך אישור בכתב מרופא צלילה לפני יום הפעילות. הגעה בלי אישור נדרש, אי-מעבר השאלון במקום, הגעה תחת אלכוהול או סמים, או אי-עמידה בגיל, בתעודה או ברענון חובה, כולל צולל שלא צלל 6 חודשים בלי צלילת רענון, מונעת השתתפות ותיחשב ביטול מאוחר ללא החזר. במניעה רפואית פתאומית עם אישור רופא שנמסר לפני הפעילות, החברה מאפשרת שינוי מועד חד-פעמי ללא עלות בכפוף לזמינות, או שובר זיכוי.</li>
            <li>לקוח פרטי זכאי לשינוי מועד אחד ללא עלות עד 48 שעות לפני פעילות יומית, ועד 72 שעות לפני קורס, בכפוף לזמינות ולהפרשי מחיר. קבוצה רשאית לבקש שינוי מועד בלי דמי שינוי עד 14 ימים לפני הפעילות, בכפוף לזמינות ולתנאי ספקי צד ג׳. בקשה מאוחרת יותר כפופה לזמינות ועשויה להיחשב ביטול לפי המדרגות.</li>
          </ul>
        </section>

        <section className="cancel-section" id="lodging">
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

        <section className="cancel-section" id="refund">
          <h2>החזר כספי ועדיפות החוק</h2>
          <p>
            החזר כספי שמגיע ללקוח יבוצע בתוך 14 ימים מיום קבלת הודעת הביטול, אחרי השלמת פרטי הזיהוי,
            באותו אמצעי תשלום שבו בוצעה העסקה, כרטיס אשראי או העברה בנקאית. ללקוח תישלח אסמכתא על ביטול החיוב או על ההחזר.
          </p>
          <p>
            אין במדיניות זו כדי לגרוע מזכויות הצרכן בחוק הגנת הצרכן, התשמ״א–1981 ובתקנותיו.
            אם הוראה במדיניות סותרת הוראה קוגנטית בדין שחל על לקוח פרטי, יגברו הוראות החוק.
          </p>
          <p className="cancel-company">דיפ תיירות מדבר וים בע״מ | ח.פ. 515267763 | חוף אלמוג, סמטת טורקיז 2, אילת | טל׳ 054-2444505 | אתר deepsiam.co.il</p>
          <p>בברכה, דיפ תיירות מדבר וים. איש קשר: איציק זילברמן. טל׳ <a href={PHONE_HREF}>054-2444505</a>. דוא״ל i0542444505@gmail.com.</p>
        </section>
      </main>

      <nav className="cancel-cross" aria-label="אתרים נוספים">
        <Link href="/">אטרקציות באילת 360</Link>
        <Link href={DIVING_PATH}>מועדון צלילה דיפ סיאם</Link>
        <Link href={ATTRACTIONS_PATH}>אטרקציות באילת</Link>
        <Link href={LODGING_PATH}>לינה באילת</Link>
      </nav>
      <footer className="cancel-foot">
        <span>תנאי ביטול · דיפ תיירות מדבר וים</span>
        <span>
          <a href={PHONE_HREF}>054-2444505</a>
        </span>
        <span>חוף אלמוג, אילת</span>
      </footer>
    </div>
  );
}
