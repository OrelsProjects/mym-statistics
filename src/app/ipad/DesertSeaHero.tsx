import React from "react";

/**
 * Eilat header photo with a slow cloud drift. Used only on the iPad presentation layout.
 * `bleed` = full-width strip at the top of a 12.9" screen; `card` = rounded in-column banner for narrower /ipad widths.
 */
export default function DesertSeaHero({ variant = "card" }: { variant?: "card" | "bleed" }) {
  const bleed = variant === "bleed";
  return (
    <div
      className={
        bleed
          ? "desert-sea-hero desert-sea-hero-bleed relative w-full overflow-hidden"
          : "desert-sea-hero relative h-44 overflow-hidden rounded-[1.75rem] shadow-[0_8px_24px_rgba(15,23,42,0.12)] ring-1 ring-[#E2E8F0] xl:h-52"
      }
      data-testid="desert-sea-hero"
      data-variant={variant}
      aria-hidden
    >
      <img
        src="/ipad/header-eilat-sea.webp"
        alt=""
        width={850}
        height={478}
        className="absolute inset-0 h-full w-full object-cover object-[center_40%]"
      />
      <div className="desert-sea-clouds">
        <span className="desert-sea-cloud c1" />
        <span className="desert-sea-cloud c2" />
        <span className="desert-sea-cloud c3" />
      </div>
    </div>
  );
}
