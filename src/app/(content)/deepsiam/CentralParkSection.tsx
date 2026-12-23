import Link from "next/link";
import { PRIVATE_BOOKING_URL } from "./lodgingUnits";
import { LODGING_BOOKING_ENABLED } from "./lodgingReference";
import {
  CENTRAL_PARK_ADDRESS,
  CENTRAL_PARK_COMPLEX,
  CENTRAL_PARK_UNITS,
  centralParkBookingHref,
} from "./centralPark";
import { centralParkNightlyPrices, centralParkPriceText } from "./centralParkPrices";
import { CpShare } from "./CpInteractive";
import { lodgingImageAlt, lodgingImageMeta } from "@/lib/lodgingImages";
import "./centralPark.css";

const L = (path: string, base?: string) => (base && path.startsWith("/deepsiam") ? base + path.slice("/deepsiam".length) : path);

/** Card grid for the five Central Park suites. No numeric price. */
export async function CentralParkSection({ base, showHeading = true }: { base?: string; showHeading?: boolean }) {
  const prices = await centralParkNightlyPrices();
  return (
    <section aria-label={CENTRAL_PARK_COMPLEX}>
      {showHeading && (
        <>
          <h2 className="cp-h2">{CENTRAL_PARK_COMPLEX} – 5 סוויטות חדשות</h2>
          <p className="cp-address">{CENTRAL_PARK_ADDRESS}</p>
        </>
      )}
      <div className="cp-grid">
        {CENTRAL_PARK_UNITS.map(unit => (
          <article key={unit.id} className="cp-card" data-testid="central-park-unit" id={unit.slug}>
            <div className="cp-photo">
              {unit.images[0] ? (
                <img
                  src={unit.images[0]}
                  alt={lodgingImageAlt(unit.images[0], unit.h1)}
                  width={lodgingImageMeta(unit.images[0]).width}
                  height={lodgingImageMeta(unit.images[0]).height}
                  loading="lazy"
                  decoding="async"
                />
              ) : null}
              <CpShare path={L(unit.path, base)} label={`שיתוף ${unit.name}`} />
            </div>
            <p className="cp-badge">חדש · {CENTRAL_PARK_COMPLEX}</p>
            <h3><Link href={L(unit.path, base)}>{unit.name}</Link></h3>
            <ul className="cp-chips">
              <li>{unit.facts.guests}</li>
              <li>{unit.facts.bedrooms}</li>
              <li>{unit.facts.size}</li>
            </ul>
            <p className="cp-sum">{unit.card}</p>
            <div className="cp-foot">
              <span className="cp-price" data-testid="central-park-price">{centralParkPriceText(prices[unit.id])}</span>
              <div className="cp-actions">
                {LODGING_BOOKING_ENABLED && (
                  <Link className="cp-btn solid" href={centralParkBookingHref(unit.id)} data-testid="central-park-book">בקשת הזמנה באתר</Link>
                )}
                <a className="cp-btn ghost" href={PRIVATE_BOOKING_URL} target="_blank" rel="noopener noreferrer" data-testid="central-park-buy">לרכישה</a>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
