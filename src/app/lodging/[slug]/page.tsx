import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Rubik } from "next/font/google";
import { jsonLdHtml } from "@/lib/seoJsonLd";
import { SITE_ORIGIN } from "@/lib/agentsSeo";
import { lodgingOgImage } from "@/lib/defaultOg";
import { PHONE_HREF } from "@/lib/homePage";
import { APARTMENT_OPERATOR, SUN_AND_VIEW_POLICY } from "@/lib/lodgingFacts";
import { LODGING_APARTMENT_SLUGS, apartmentJsonLd, lodgingApartmentBySlug } from "@/lib/lodgingApartments";
import { livoCodeForApartment } from "@/lib/livoProperties";
import { LodgeChrome } from "../LodgingHome";
import { LodgePhoto } from "../LodgePhoto";
import { LivoBookButton, LivoPaidNotice } from "../LivoBooking";
import "../lodging.css";

const rubik = Rubik({
  subsets: ["hebrew", "latin"],
  weight: ["500", "600", "700"],
  display: "swap",
  variable: "--font-rubik",
});

export const dynamicParams = true;

export function generateStaticParams() {
  return LODGING_APARTMENT_SLUGS.map(slug => ({ slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const unit = lodgingApartmentBySlug(params.slug);
  if (!unit) notFound();
  const canonical = `${SITE_ORIGIN}${unit.path}`;
  return {
    applicationName: "לינה באילת",
    title: { absolute: unit.title },
    description: unit.meta,
    robots: { index: true, follow: true },
    alternates: { canonical },
    openGraph: {
      type: "website",
      url: canonical,
      siteName: "לינה באילת",
      locale: "he_IL",
      title: { absolute: unit.title },
      description: unit.meta,
      images: [lodgingOgImage],
    },
  };
}

export default function ApartmentPage({ params }: { params: { slug: string } }) {
  const unit = lodgingApartmentBySlug(params.slug);
  if (!unit) notFound();
  const livoCode = livoCodeForApartment(unit.slug);
  const [main, ...rest] = unit.images;
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(apartmentJsonLd(unit)) }} />
      <div className={`lodge ${rubik.variable}`} dir="rtl">
        <LivoPaidNotice />
        <LodgeChrome current={unit.name} />
        <main className="wrap lodge-unit">
          <nav className="lodge-crumbs" aria-label="ניווט">
            <Link href="/">אטרקציות באילת 360</Link>
            <span aria-hidden="true"> ‹ </span>
            <Link href="/lodging">לינה באילת</Link>
            <span aria-hidden="true"> ‹ </span>
            <b>{unit.name}</b>
          </nav>
          <p className="stay-guests">{unit.guests}</p>
          <h1>{unit.h1}</h1>
          <p className="lead">{unit.summary}</p>
          <div className="stay-photos unit-gallery">
            {main ? <LodgePhoto src={main} fallback={`${unit.name} באילת`} eager /> : null}
            {rest.length > 0 && (
              <div className="stay-thumbs">
                {rest.map(src => <LodgePhoto key={src} src={src} fallback={`${unit.name} באילת`} />)}
              </div>
            )}
          </div>
          <ul className="stay-points">
            {unit.bullets.map(point => <li key={point}>{point}</li>)}
          </ul>
          <p className="stay-note">כתובת: {unit.streetAddress}, אילת. מפעיל: {APARTMENT_OPERATOR}. {unit.parking}. Wi-Fi. כניסה 15:00, יציאה 11:00.</p>
          <div className="stay-acts">
            {livoCode ? (
              <LivoBookButton className="btn solid livo-book" unitId={unit.slug} property={livoCode} label="הזמן עכשיו" />
            ) : null}
            <Link className="btn ghost" href="/lodging">חזרה ללינה באילת</Link>
          </div>
          {unit.sections.map(section => (
            <section key={section.h2} className="prose">
              <h2>{section.h2}</h2>
              {section.p.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
            </section>
          ))}
          {unit.sibling ? (
            <p className="prose">
              לעמוד של הדירה השנייה באותו בניין: <Link href={`/lodging/${unit.sibling.slug}`}>{unit.sibling.name}</Link>.
            </p>
          ) : null}
          <section className="faqs">
            <h2>שאלות נפוצות</h2>
            {unit.faq.map(faq => (
              <article key={faq.q}>
                <h3>{faq.q}</h3>
                <p>{faq.a}</p>
              </article>
            ))}
          </section>
          <p className="stay-note">{SUN_AND_VIEW_POLICY.prepayment}</p>
        </main>
        <footer className="lodge-foot">
          <span>לינה באילת</span>
          <span><a href={PHONE_HREF}>054-2444505</a></span>
        </footer>
      </div>
    </>
  );
}
