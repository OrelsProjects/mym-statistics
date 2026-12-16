import type { Metadata } from "next";
import Link from "next/link";
import { jsonLdHtml } from "@/lib/seoJsonLd";
import { SITE_ORIGIN } from "@/lib/agentsSeo";
import { DIVING_PATH, PHONE_HREF } from "@/lib/homePage";
import {
  GEAR_CANONICAL,
  GEAR_DESCRIPTION,
  GEAR_FAQS,
  GEAR_GROUPS,
  GEAR_NAME,
  GEAR_OG_DESCRIPTION,
  GEAR_TITLE,
  gearCoverImages,
  gearJsonLd,
  groupImage,
  groupProducts,
} from "@/lib/gearSite";
import { GearShell, GroupTile, MaskIcon } from "./GearShell";

const image = gearCoverImages()[0];
const abs = (src: string) => (src.startsWith("http") ? src : `${SITE_ORIGIN}${src}`);

export const metadata: Metadata = {
  applicationName: GEAR_NAME,
  title: { absolute: GEAR_TITLE },
  description: GEAR_DESCRIPTION,
  robots: { index: true, follow: true },
  alternates: { canonical: GEAR_CANONICAL },
  icons: {
    icon: [
      { url: "/favicon-360.svg", type: "image/svg+xml" },
      { url: "/favicon-360.png", sizes: "96x96", type: "image/png" },
    ],
  },
  openGraph: {
    type: "website",
    url: GEAR_CANONICAL,
    siteName: "אטרקציות באילת 360",
    locale: "he_IL",
    title: { absolute: GEAR_TITLE },
    description: GEAR_OG_DESCRIPTION,
    ...(image ? { images: [{ url: abs(image), alt: "ציוד צלילה באילת" }] } : {}),
  },
  twitter: {
    card: "summary_large_image",
    title: { absolute: GEAR_TITLE },
    description: GEAR_OG_DESCRIPTION,
    ...(image ? { images: [abs(image)] } : {}),
  },
};

export default function GearPage() {
  const shop = GEAR_GROUPS.filter(g => !g.rental);
  const rental = GEAR_GROUPS.filter(g => g.rental);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(gearJsonLd()) }} />
      <GearShell>
        <section className="gear-hero">
          <p className="kicker"><MaskIcon className="mast-ico" /> חנות ציוד צלילה</p>
          <h1>ציוד צלילה באילת</h1>
          <p className="lead">
            ציוד צלילה מהחנות של מועדון דיפ סיאם בחוף אלמוג: מסכות, סנפירים, חליפות, מאזני ציפה, ווסתים, מחשבי צלילה ואביזרים,
            עם מחיר ומחיר זכאי הנחה ליד כל מוצר. לצד המכירה יש גם <Link href="/diving-equipment/equipment-rental">השכרת ציוד צלילה</Link>.
            לשאלות על מידה והתאמה: <a href={PHONE_HREF}>054-2444505</a>.
          </p>
          <div className="hero-acts">
            <a className="btn solid" href="#shop">לקטגוריות הציוד</a>
            <a className="btn ghost" href="#rental">להשכרת ציוד</a>
          </div>
        </section>

        <main>
          <section className="band" id="shop">
            <div className="wrap">
              <h2>קטגוריות בחנות ציוד הצלילה</h2>
              <p className="band-lead">בחרו קטגוריה כדי לראות את המוצרים, התמונות והמחירים.</p>
              <div className="gts">
                {shop.map(g => <GroupTile key={g.slug} group={g} image={groupImage(g)} count={groupProducts(g).length} />)}
              </div>
            </div>
          </section>

          <section className="band alt" id="rental">
            <div className="wrap">
              <h2>השכרת ציוד צלילה באילת</h2>
              <p className="band-lead">למי שמעדיף לשכור: סט ציוד מלא, פריטים בודדים, מכלים, נייטרוקס וסקוטרים.</p>
              <div className="gts gts-rent">
                {rental.map(g => <GroupTile key={g.slug} group={g} image={groupImage(g)} count={groupProducts(g).length} />)}
              </div>
            </div>
          </section>

          <section className="band" id="guide">
            <div className="wrap prose">
              <h2>איך בוחרים ציוד צלילה</h2>
              <h3>ציוד בסיסי לצולל מתחיל</h3>
              <p>מי שסיים קורס צלילה ורוצה ציוד משלו מתחיל בדרך כלל ממסכה, שנורקל וסנפירים, ומוסיף נעלי צלילה וחליפה לפי עונת הצלילה. מאזן ציפה, וסת ומחשב צלילה הם השלב הבא, ואפשר לשאול אותנו על התאמה בין הפריטים.</p>
              <h3>ציוד לצלילה טכנית</h3>
              <p>לצוללים טכניים יש מדורים נפרדים לציוד סיידמאונט, למערכות סגורות ולסקוטרים תת־ימיים, וגם מכלים וברזים וקיטים לטיפול בווסתים.</p>
              <h3>מחירים וזכאי הנחה</h3>
              <p>ליד כל מוצר מופיע המחיר הרגיל, ומתחתיו מחיר זכאי הנחה למי שזכאי לו. כפתור לרכישה פותח את עמוד המוצר בקופה של המועדון.</p>
              <p>מחפשים פעילות ולא ציוד? עברו ל<Link href={DIVING_PATH}>צלילה באילת</Link> לקורסים, לצלילות מודרכות ולצלילות היכרות.</p>
            </div>
          </section>

          <section className="band alt" id="faq">
            <div className="wrap">
              <h2>שאלות נפוצות על ציוד צלילה באילת</h2>
              <div className="faqs">
                {GEAR_FAQS.map(f => (
                  <article key={f.q}>
                    <h3>{f.q}</h3>
                    <p>{f.a}</p>
                  </article>
                ))}
              </div>
            </div>
          </section>
        </main>
      </GearShell>
    </>
  );
}
