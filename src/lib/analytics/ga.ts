/** Public GA4 Measurement ID for www.0542444505.com. Safe to ship in client HTML. */
export const DEFAULT_GA_MEASUREMENT_ID = "G-PDL1ESDFBQ";

const GA_MEASUREMENT_ID_PATTERN = /^G-[A-Z0-9]+$/i;

/**
 * Resolves the GA4 Measurement ID from `NEXT_PUBLIC_GA_MEASUREMENT_ID`,
 * falling back to the site default. Invalid overrides return null so the
 * layout can skip injecting the tag.
 */
export function getGaMeasurementId(): string | null {
  const measurementId =
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() || DEFAULT_GA_MEASUREMENT_ID;
  return GA_MEASUREMENT_ID_PATTERN.test(measurementId) ? measurementId : null;
}
