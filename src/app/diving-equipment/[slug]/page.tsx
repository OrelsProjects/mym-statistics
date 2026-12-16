import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { jsonLdHtml } from "@/lib/seoJsonLd";
import { SITE_ORIGIN } from "@/lib/agentsSeo";
import { PHONE_HREF } from "@/lib/homePage";
import {
  GEAR_GROUPS,
  GEAR_NAME,
  GEAR_PATH,
  gearCards,
  groupBySlug,
  groupDescription,
  groupImage,
  groupJsonLd,
  groupPath,
  groupTitle,
} from "@/lib/gearSite";
import { GearShell, GearProduct, MaskIcon } from "../GearShell";

type Props = { params: { slug: string } };

export const dynamicParams = false;

export function generateStaticParams() {
  return GEAR_GROUPS.map(g => ({ slug: g.slug }));
}

export function generateMetadata({ params }: Props): Metadata {
  const group = groupBySlug(params.slug);
  if (!group) return { robots: { index: false, follow: false } };
  const url = `${SITE_ORIGIN}${groupPath(group)}`;
  const title = groupTitle(group);
  const description = groupDescription(group);
  const image = groupImage(group);
  const abs = image ? (image.startsWith("http") ? image : `${SITE_ORIGIN}${image}`) : null;
  return {
    title: { absolute: title },
    description,
    robots: { index: true, follow: true },
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      siteName: "אטרקציות באילת 360",
      locale: "he_IL",
      title: { absolute: title },
      description,
      ...(abs ? { images: [{ url: abs, alt: `${group.title} – ציוד צלילה באילת` }] } : {}),
    },
    twitter: { card: "summary_large_image", title: { absolute: title }, description, ...(abs ? { images: [abs] } : {}) },
  };
}

export default function GearGroupPage({ params }: Props) {
  const group = groupBySlug(params.slug);
  if (!group) notFound();
  const cards = gearCards(group);
  const others = GEAR_GROUPS.filter(g => g.slug !== group.slug);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(groupJsonLd(group)) }} />
      <GearShell current={group.slug}>
        <nav className="gear-crumbs" aria-label="פירורי לחם">
          <Link href="/">ראשי</Link>
          <span aria-hidden="true">›</span>
          <Link href={GEAR_PATH}>{GEAR_NAME}</Link>
          <span aria-hidden="true">›</span>
          <span aria-current="page">{group.title}</span>
        </nav>
        <section className="gear-hero gear-hero-sub">
          <p className="kicker"><MaskIcon className="mast-ico" /> {group.rental ? "השכרת ציוד" : "חנות ציוד צלילה"}</p>
          <h1>{group.rental ? "השכרת ציוד צלילה באילת" : `${group.title} – ציוד צלילה באילת`}</h1>
          <p className="lead">
            {group.blurb} {group.rental ? `${cards.length} אפשרויות השכרה` : `${cards.length} מוצרים`} עם מחיר ומחיר זכאי הנחה.
            לשאלות על מידה, התאמה וזמינות: <a href={PHONE_HREF}>054-2444505</a>.
          </p>
        </section>
        <main>
          <section className="band">
            <div className="wrap">
              <h2>{group.rental ? "מחירון השכרת ציוד צלילה" : `${group.title} – מוצרים ומחירים`}</h2>
              <div className="gps">
                {cards.map(c => <GearProduct key={c.id} card={c} />)}
              </div>
            </div>
          </section>
          <section className="band alt">
            <div className="wrap">
              <h2>עוד קטגוריות של ציוד צלילה</h2>
              <ul className="gear-chips">
                {others.map(g => <li key={g.slug}><Link href={groupPath(g)}>{g.title}</Link></li>)}
                <li><Link href={GEAR_PATH}>כל ציוד הצלילה</Link></li>
              </ul>
            </div>
          </section>
        </main>
      </GearShell>
    </>
  );
}
