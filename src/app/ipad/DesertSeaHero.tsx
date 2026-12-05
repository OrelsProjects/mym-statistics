import React from "react";

/**
 * The desert-and-sea catalog header photo (the same asset the original SochnimHeader used),
 * with a slow cloud drift over the sky. Used only on the iPad presentation layout.
 */
export default function DesertSeaHero() {
  return (
    <div className="desert-sea-hero relative h-44 overflow-hidden rounded-[1.75rem] shadow-[0_8px_24px_rgba(15,23,42,0.12)] ring-1 ring-[#E2E8F0] xl:h-52" data-testid="desert-sea-hero" aria-hidden>
      <img
        src="/sochnim/header-desert-sea.webp"
        alt=""
        width={1600}
        height={680}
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
