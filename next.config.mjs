import { readFileSync } from "fs";

const deeptoursRedirectsRaw = JSON.parse(readFileSync(new URL("./src/app/(content)/sochnim/data/redirects.json", import.meta.url), "utf8"));
const phase3Redirects = JSON.parse(readFileSync(new URL("./src/app/(content)/sochnim/data/phase3-redirects.json", import.meta.url), "utf8"));
const cleanSlugs = JSON.parse(readFileSync(new URL("./src/app/(content)/sochnim/data/clean-slugs.json", import.meta.url), "utf8"));
const phase3BySource = new Map(phase3Redirects.map(row => [row.source, row.destination]));
// Follows LODGING_BOOKING_ENABLED in src/app/(content)/deepsiam/lodgingReference.ts. Flip that one constant to bring the module back.
const lodgingBookingEnabled = /export const LODGING_BOOKING_ENABLED = true\b/.test(
  readFileSync(new URL("./src/app/(content)/deepsiam/lodgingReference.ts", import.meta.url), "utf8"),
);
const pricelistSlugs = JSON.parse(readFileSync(new URL("./src/app/(content)/sochnim/data/pricelist-slugs.json", import.meta.url), "utf8"));
const deepsiam404Redirects = JSON.parse(readFileSync(new URL("./src/app/(content)/deepsiam/data/removed-404-redirects.json", import.meta.url), "utf8"));
const deepsiamReadableSlugs = JSON.parse(readFileSync(new URL("./src/app/(content)/deepsiam/data/readable-slugs.json", import.meta.url), "utf8"));
const clubLodgingCanonical = deepsiamReadableSlugs["/deepsiam/promotions/jacobeilat/PricelistItem19244169342839"];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // sitemap lastmod = the deploy that last changed the catalog content
  env: { SITE_BUILD_TIME: new Date().toISOString() },
  // the separate /deeptours section was merged into /sochnim (Itzik, 1.12.2026)
  async redirects() {
    const workshops = "/sochnim/workshops";
    const publicWorkshops = "/eilat-attractions/workshops";
    // Exact subcategory roots only — do not use a wildcard, so product pages
    // under these paths keep working.
    const retiredWorkshopSubs = [
      "/workshopfree-diving",
      "/WorkshopsBoutique",
    ];
    // Old insurance product slugs (the source site's idive ids) go to the one public address.
    const insuranceSlugs = [
      ["idive-1533", "shnati-425-yamim"],
      ["idive-1560", "le-yomayim"],
      ["idive-1562", "harhava-mi-yomayim"],
      ["idive-1531", "le-hamisha-yamim"],
      ["idive-1532", "harhava-mi-hamisha-yamim"],
    ];
    const insuranceBases = [
      "/deepsiam",
      "/c/Fw0rQxPXCGyD0LJofRKE1a_f",
      "/c/Ms6pVsiBslQqajdddDU0",
    ];
    const insuranceRedirects = insuranceBases.flatMap(base =>
      insuranceSlugs.map(([from, to]) => ({
        source: `${base}/insurance/${from}`,
        destination: `${base}/insurance/${to}`,
        permanent: true,
      })),
    );
    // Eilat Attractions lodging cleanup: Abraham Hostel, Lotus, Room 4 and Room 5
    // were removed. Old product and share URLs land on the lodging category.
    const retiredLodgingIds = ["7892", "6641", "6639", "6638", "6637", "6614", "6546", "6545"];
    const publicCatalog = "/eilat-attractions";
    const ipadCatalog = "/ipad/uiMqxpklD6CyuyT6Hw6FAi_4";
    const lodgingHome = "/lodging";
    const retiredLodgingRedirects = retiredLodgingIds.flatMap(id => [
      { source: `/sochnim/dt/${id}`, destination: lodgingHome, statusCode: 301 },
      { source: `${publicCatalog}/dt/${id}`, destination: lodgingHome, statusCode: 301 },
      { source: `${ipadCatalog}/dt/${id}`, destination: `${ipadCatalog}/accommodation-in-eilat`, permanent: true },
    ]);
    const retiredShareTokens = [
      "toK6HUbKRBmc_769mnod", // יחידת לוטוס
      "O7KgPn4TzdD6gt3wVL3W", // אברהם הוסטל אילת
      "fmTeTYa-EEpNXlFZZpe6", // אברהם הוסטל נצרת
      "oATlh-e2BkQq2fBuUjYS", // אברהם הוסטל תל אביב
      "R2HtzIRc75DgvQWnrsEH", // אברהם הוסטל ירושלים
      "nkHyLRDoS1sTAoL6lq6q", // לינת חניכי קורס צלילה באברהם הוסטל
      "5smVG_7UzgElIYz8mJgC", // סוויטות דיפ סיאם – חדר 5
      "n3PReLVSTjRtkDXwbIgY", // סוויטות דיפ סיאם – חדר 4
    ];
    const retiredShareRedirects = retiredShareTokens.map(token => ({
      source: `/s/${token}`,
      destination: "/lodging",
      statusCode: 301,
    }));
    // Eilat Attractions marine cleanup: nitrox, Moshe Rock, Atlantis, and the
    // Eilat dive course were removed from אטרקציות ימיות. Old product and share
    // URLs land on the marine-activity category. The 1+2 course package stays
    // listed under חבילות ים ומדבר.
    const retiredMarineIds = ["6616", "6613", "6146", "6141"];
    const marineCategory = "/sochnim/marine-activity";
    const retiredMarineRedirects = retiredMarineIds.flatMap(id => [
      { source: `/sochnim/dt/${id}`, destination: marineCategory, statusCode: 301 },
      { source: `${publicCatalog}/dt/${id}`, destination: `${publicCatalog}/marine-activity`, statusCode: 301 },
      { source: `${ipadCatalog}/dt/${id}`, destination: `${ipadCatalog}/marine-activity`, statusCode: 301 },
    ]);
    const retiredMarineShareTokens = [
      "tXTtdRJDd_3dbDclN3ya", // קורס נייטרוקס
      "BsD9kcE59dDZw3jlEA7F", // קורס צלילה באילת
      "HrnEtFDeAFOgyYEQfcvz", // סלע משה
      "6QyA39H_pNY7T_GlYErW", // אטלנטיס
    ];
    const retiredMarineShareRedirects = retiredMarineShareTokens.map(token => ({
      source: `/s/${token}`,
      destination: `${publicCatalog}/marine-activity`,
      statusCode: 301,
    }));
    // Speedboat cruise (6352) retired: every legacy URL lands on marine-activity in one hop.
    const retiredSpeedboatIds = ["6352"];
    const retiredSpeedboatSlugs = ["speedboat-cruise-eilat"];
    const marinePublic = `${publicCatalog}/marine-activity`;
    const retiredSpeedboatRedirects = [
      ...retiredSpeedboatIds.flatMap(id => [
        { source: `/sochnim/dt/${id}`, destination: marinePublic, statusCode: 301 },
        { source: `${publicCatalog}/dt/${id}`, destination: marinePublic, statusCode: 301 },
        { source: `${ipadCatalog}/dt/${id}`, destination: marinePublic, statusCode: 301 },
        { source: `/c/uiMqxpklD6CyuyT6Hw6FAi_4/dt/${id}`, destination: marinePublic, statusCode: 301 },
        { source: `/deeptours/item/${id}`, destination: marinePublic, statusCode: 301 },
      ]),
      ...retiredSpeedboatSlugs.flatMap(slug => [
        { source: `/sochnim/${slug}`, destination: marinePublic, statusCode: 301 },
        { source: `${publicCatalog}/${slug}`, destination: marinePublic, statusCode: 301 },
        { source: `${ipadCatalog}/${slug}`, destination: marinePublic, statusCode: 301 },
        { source: `/c/uiMqxpklD6CyuyT6Hw6FAi_4/${slug}`, destination: marinePublic, statusCode: 301 },
      ]),
    ];
    const retiredSpeedboatShareRedirects = [
      { source: "/s/N3plxNPpjz5EIUBXMOZG", destination: marinePublic, statusCode: 301 },
    ];
    // Underwater observatory (4991) retired: every legacy URL lands on the attractions home in one hop.
    const retiredObservatoryIds = ["4991"];
    const retiredObservatorySlugs = ["underwater-observatory-eilat"];
    const retiredObservatoryRedirects = [
      ...retiredObservatoryIds.flatMap(id => [
        { source: `/sochnim/dt/${id}`, destination: publicCatalog, statusCode: 301 },
        { source: `${publicCatalog}/dt/${id}`, destination: publicCatalog, statusCode: 301 },
        { source: `${ipadCatalog}/dt/${id}`, destination: publicCatalog, statusCode: 301 },
        { source: `/c/uiMqxpklD6CyuyT6Hw6FAi_4/dt/${id}`, destination: publicCatalog, statusCode: 301 },
        { source: `/deeptours/item/${id}`, destination: publicCatalog, statusCode: 301 },
      ]),
      ...retiredObservatorySlugs.flatMap(slug => [
        { source: `/sochnim/${slug}`, destination: publicCatalog, statusCode: 301 },
        { source: `${publicCatalog}/${slug}`, destination: publicCatalog, statusCode: 301 },
        { source: `${ipadCatalog}/${slug}`, destination: publicCatalog, statusCode: 301 },
        { source: `/c/uiMqxpklD6CyuyT6Hw6FAi_4/${slug}`, destination: publicCatalog, statusCode: 301 },
      ]),
    ];
    const retiredObservatoryShareRedirects = [
      { source: "/s/pVP5pmqins3vuAoEYa9O", destination: publicCatalog, statusCode: 301 },
    ];
    // Eilat Attractions desert cleanup: the two Tomcar trips were removed from
    // אטרקציות מדבר. Old product and share URLs land on the desert-trips category.
    const retiredTomcarIds = ["6346", "6345"];
    const desertCategory = "/sochnim/desert-trips";
    const retiredTomcarRedirects = retiredTomcarIds.flatMap(id => [
      { source: `/sochnim/dt/${id}`, destination: desertCategory, statusCode: 301 },
      { source: `${publicCatalog}/dt/${id}`, destination: `${publicCatalog}/desert-trips`, statusCode: 301 },
      { source: `${ipadCatalog}/dt/${id}`, destination: `${ipadCatalog}/desert-trips`, statusCode: 301 },
    ]);
    const retiredTomcarShareTokens = [
      "rLSjHR-k6VY1C5a5Ab_W", // טיול תומקארים – 4 משתתפים
      "HRvep4y5nOctyS86ki0u", // טיול תומקארים זוגי
    ];
    const retiredTomcarShareRedirects = retiredTomcarShareTokens.map(token => ({
      source: `/s/${token}`,
      destination: `${publicCatalog}/desert-trips`,
      statusCode: 301,
    }));
    const retiredTomcarLegacyRedirects = retiredTomcarIds.map(id => ({
      source: `/deeptours/item/${id}`,
      destination: `${publicCatalog}/desert-trips`,
      statusCode: 301,
    }));
    // Eilat Attractions cleanup: the empty holiday-offers subcategory and the
    // field-ops category tree were removed. Exclusive products leave the catalog.
    // Old URLs land on the parent category or the attractions home.
    const attractionsHome = "/eilat-attractions";
    const retiredFieldOpsCats = ["/more/78", "/more/79", "/more/80", "/more/81", "/more/82", "/more/83", "/more/95"];
    const retiredFieldOpsIds = ["6315", "6316", "6317", "6320", "6321", "6322", "6323", "6324", "6325", "6326", "6328", "6329", "6330", "6331", "6332", "6334", "6368", "6388"];
    const retiredFieldOpsCatRedirects = retiredFieldOpsCats.flatMap(from => [
      { source: `/sochnim${from}`, destination: attractionsHome, statusCode: 301 },
      { source: `${publicCatalog}${from}`, destination: publicCatalog, statusCode: 301 },
      { source: `${ipadCatalog}${from}`, destination: publicCatalog, statusCode: 301 },
    ]);
    const retiredFieldOpsRedirects = retiredFieldOpsIds.flatMap(id => [
      { source: `/sochnim/dt/${id}`, destination: attractionsHome, statusCode: 301 },
      { source: `${publicCatalog}/dt/${id}`, destination: publicCatalog, statusCode: 301 },
      { source: `${ipadCatalog}/dt/${id}`, destination: publicCatalog, statusCode: 301 },
    ]);
    const retiredFieldOpsShareTokens = [
      "_Lopb_DTJKfpL_H8ZzgD", // הקמת מתחם קמפינג
      "GDxitI2pIM_bv1_nhXmg", // מתחם גלמפינג באילת ובערבה הדרומית
      "uS36Ov7EM4UN3EB7hTci", // חבילת ציוד קמפינג להשכרה
      "V2qL1CXCwujod7dCCUcE", // אוהל ל- 4 אנשים
      "MnnUowXXNvUp8FoBb7S6", // אוהל ל- 10 אנשים
      "_JYqkiySSJOxyPf_mcID", // צילייה
      "HC0p0f2BokP0gx6DKInL", // מזרון שטח מפנק
      "ECgp_Msp0zOTNBhf3lzC", // תאורת שטח בסיסית
      "ALwhQnkB_Jff029k2AR4", // מחצלת לשטח
      "uT6hQGVXoYdxlyjgAZ20", // כלי בישול
      "vsb6dPG8Nmc66ESIV-tY", // סיר פויקה מס’ 6
      "YCdMMmoDmOKp9xAA6ZR2", // מנגל לשטח
      "m194_zKQo5MO3twmkL3R", // הקפצת ציוד לחניוני לילה
      "NZyFikfi7RHFsnR6qCQT", // הקפצות ציוד מחניון לילה אחד לשני
      "fyIrw0k5BnW_KyG0Xtta", // מנהלות שטח לקבוצות גדולות
      "EzJ44xQeAETgkCblO9up", // פריסת שטח במדבר
      "_wkZ3J_AtKpVKzDVgPIM", // מנהלות אופניים
      "yrqW5B0Gl9biJifZ_9Lh", // טרמוקן
    ];
    const retiredFieldOpsShareRedirects = retiredFieldOpsShareTokens.map(token => ({
      source: `/s/${token}`,
      destination: publicCatalog,
      statusCode: 301,
    }));
    const retiredFieldOpsLegacyRedirects = [
      ...retiredFieldOpsIds.map(id => ({
        source: `/deeptours/item/${id}`,
        destination: attractionsHome,
        statusCode: 301,
      })),
      ...["78", "79", "80", "81", "82", "83", "95"].map(id => ({
        source: `/deeptours/cat/${id}`,
        destination: attractionsHome,
        statusCode: 301,
      })),
    ];
    // PricelistItem URLs -> final clean public slugs in one hop. statusCode 301 (not Next's default 308).
    // next.config redirects run before middleware, so these must already be the canonical destination.
    const lodgingClean = {
      "/sochnim/couples-studio-rakefet": "/lodging#studio-rakefet",
      "/sochnim/garden-suite": "/lodging#garden-suite",
      "/sochnim/agas-suite-eilat": "/lodging#agas",
      "/sochnim/sea-view-family-suite": "/lodging#family-rakefet",
    };
    const finalCatalogPath = path => cleanSlugs[path] ?? path;
    const publicFromCatalog = path => {
      const next = finalCatalogPath(path);
      if (lodgingClean[next]) return lodgingClean[next];
      if (next === "/sochnim") return publicCatalog;
      return `${publicCatalog}${next.replace(/^\/sochnim/, "")}`;
    };
    const staffFromCatalog = path => {
      const next = finalCatalogPath(path);
      return lodgingClean[next] ?? next;
    };
    const ipadFromCatalog = path => {
      const dest = publicFromCatalog(path);
      if (dest.startsWith("/lodging") || dest === publicCatalog) return dest;
      return dest.replace(publicCatalog, ipadCatalog);
    };
    const pricelistRedirects = Object.entries(pricelistSlugs).flatMap(([from]) => {
      const relFrom = from.replace(/^\/sochnim/, "");
      return [
        { source: from, destination: staffFromCatalog(from), statusCode: 301 },
        { source: `${publicCatalog}${relFrom}`, destination: publicFromCatalog(from), statusCode: 301 },
        { source: `${ipadCatalog}${relFrom}`, destination: ipadFromCatalog(from), statusCode: 301 },
      ];
    });
    const deeptoursRedirects = deeptoursRedirectsRaw.map(row => ({
      source: row.source,
      destination: phase3BySource.get(row.source) ?? row.destination,
      statusCode: 301,
    }));
    const bareLegacyRedirects = [
      { source: "/accommodation-in-eilat", destination: lodgingHome, statusCode: 301 },
      { source: "/rentals", destination: publicCatalog, statusCode: 301 },
      { source: "/schools", destination: publicCatalog, statusCode: 301 },
      ...retiredLodgingIds.map(id => ({
        source: `/dt/${id}`,
        destination: lodgingHome,
        statusCode: 301,
      })),
    ];
    const missingLegacyRedirects = [
      ["/rentals", publicCatalog, "/sochnim"],
      ["/schools", publicCatalog, "/sochnim"],
      ["/workshops/WorkshopsBoutique", publicWorkshops, workshops],
      ["/workshops/workshops-boutique", publicWorkshops, workshops],
      ["/workshops/workshopfree-diving", publicWorkshops, workshops],
      ["/workshops/freediving", publicWorkshops, workshops],
    ].flatMap(([from, publicTo, staffTo]) => [
      { source: `/c/uiMqxpklD6CyuyT6Hw6FAi_4${from}`, destination: publicTo, statusCode: 301 },
      { source: `${publicCatalog}${from}`, destination: publicTo, statusCode: 301 },
      { source: `/sochnim${from}`, destination: staffTo, statusCode: 301 },
      { source: `${ipadCatalog}${from}`, destination: publicTo, statusCode: 301 },
    ]);
    const lodgingSlugRedirects = [
      ["/deepsiam/promotions/jacobeilat/manual-signup", "/deepsiam/promotions/jacobeilat/divers-lodging-gold"],
      ["/deepsiam/promotions/jacobeilat/PricelistItem5998570392884", "/deepsiam/promotions/jacobeilat/divers-lodging-savings"],
    ].flatMap(([from, to]) => {
      const relFrom = from.replace(/^\/deepsiam/, "");
      const relTo = to.replace(/^\/deepsiam/, "");
      return [
        { source: from, destination: to, statusCode: 301 },
        { source: `/c/Fw0rQxPXCGyD0LJofRKE1a_f${relFrom}`, destination: `/c/Fw0rQxPXCGyD0LJofRKE1a_f${relTo}`, statusCode: 301 },
        { source: `/c/Ms6pVsiBslQqajdddDU0${relFrom}`, destination: `/c/Ms6pVsiBslQqajdddDU0${relTo}`, statusCode: 301 },
      ];
    });
    const emptyAttractionCategories = [
      ["/desert-and-sea-packages/holyday-offers", "/desert-and-sea-packages"],
      ["/desert-and-sea-packages/packages", "/desert-and-sea-packages"],
      ["/beach-events-and-parties/kisuski/kisusmeal", "/beach-events-and-parties/kisuski"],
    ];
    const emptyAttractionRedirects = emptyAttractionCategories.flatMap(([from, to]) => [
      { source: `/sochnim${from}`, destination: `/sochnim${to}`, statusCode: 301 },
      { source: `${publicCatalog}${from}`, destination: `${publicCatalog}${to}`, statusCode: 301 },
      { source: `${ipadCatalog}${from}`, destination: `${ipadCatalog}${to}`, statusCode: 301 },
    ]);
    return [
      ...(lodgingBookingEnabled ? [] : [{ source: "/deepsiam/lodging-booking", destination: "/deepsiam/promotions", permanent: false }]),
      ...emptyAttractionRedirects,
      ...insuranceRedirects,
      { source: "/ipad", destination: "/ipad/uiMqxpklD6CyuyT6Hw6FAi_4", permanent: false },
      { source: "/ipad/", destination: "/ipad/uiMqxpklD6CyuyT6Hw6FAi_4", permanent: false },
      // `/` is the public homepage in src/app/page.tsx (HTTP 200).
      // Do not add a static redirect for `/` here.
      ...retiredWorkshopSubs.flatMap(sub => [
        { source: `${workshops}${sub}`, destination: workshops, statusCode: 301 },
        { source: `${publicWorkshops}${sub}`, destination: publicWorkshops, statusCode: 301 },
      ]),
      ...retiredTomcarLegacyRedirects,
      ...retiredFieldOpsLegacyRedirects,
      ...bareLegacyRedirects,
      ...missingLegacyRedirects,
      ...deeptoursRedirects,
      ...pricelistRedirects,
      ...lodgingSlugRedirects,
      ...retiredLodgingRedirects,
      ...retiredShareRedirects,
      ...retiredMarineRedirects,
      ...retiredMarineShareRedirects,
      ...retiredSpeedboatRedirects,
      ...retiredSpeedboatShareRedirects,
      ...retiredObservatoryRedirects,
      ...retiredObservatoryShareRedirects,
      ...retiredTomcarRedirects,
      ...retiredTomcarShareRedirects,
      ...retiredFieldOpsCatRedirects,
      ...retiredFieldOpsRedirects,
      ...retiredFieldOpsShareRedirects,
      // Deep Siam lodging cleanup (Itzik, 10.12.2026; see deepsiam/data/catalog-edits.json):
      // לינה משותפת was removed and its kept item moved to לינת צוללים.
      { source: "/deepsiam/promotions/Accommodation-in-Eilat/PricelistItem19244169342839", destination: clubLodgingCanonical, permanent: false },
      { source: "/deepsiam/promotions/Accommodation-in-Eilat/:rest*", destination: "/lodging", statusCode: 301 },
      { source: "/deepsiam/promotions/jacobeilat/students-lodging", destination: "/lodging", statusCode: 301 },
      ...[
        // /deepsiam/promotions and /deepsiam/promotions/lina-pratit stay on this site (HTTP 200)
        // so the private-lodging catalog and the Central Park unit pages remain public.
        "/deepsiam/promotions/jacobeilat",
        "/sochnim/accommodation-in-eilat",
        "/eilat-attractions/accommodation-in-eilat",
        "/c/Fw0rQxPXCGyD0LJofRKE1a_f/promotions",
        "/c/Fw0rQxPXCGyD0LJofRKE1a_f/promotions/jacobeilat",
        "/c/Fw0rQxPXCGyD0LJofRKE1a_f/promotions/lina-pratit",
        "/c/Ms6pVsiBslQqajdddDU0/promotions",
        "/c/Ms6pVsiBslQqajdddDU0/promotions/jacobeilat",
        "/c/Ms6pVsiBslQqajdddDU0/promotions/lina-pratit",
      ].map(source => ({ source, destination: "/lodging", statusCode: 301 })),
      // Deep Siam specialisations cleanup (Itzik, 13.12.2026): טכנאי אודייב IANTD (2233) was removed.
      // Old product, public-catalog, and share URLs land on the specialisations category.
      { source: "/deepsiam/diving-school/specialisations/PricelistItem17199112982233", destination: "/deepsiam/diving-school/specialisations", permanent: true },
      { source: "/c/:token/diving-school/specialisations/PricelistItem17199112982233", destination: "/c/:token/diving-school/specialisations", permanent: true },
      { source: "/s/Gqzx0SqEzllOxsE-ibAY", destination: "/deepsiam/diving-school/specialisations", permanent: true },
      // Deep Siam equipment 404 cleanup (Itzik, 24.12.2026): 64 standalone + 7 category-only broken products,
      // plus the emptied softdrinks and finder categories. statusCode 301 (permanent:true would emit 308).
      ...deepsiam404Redirects,
      // Symbolic ₪0.10 hose removed completely (Itzik, 24.12.2026). Parent hoses category stays live.
      { source: "/deepsiam/equipment/instruments/hoses/high-pressure-hose", destination: "/deepsiam/equipment/instruments/hoses", statusCode: 301 },
      { source: "/c/:token/equipment/instruments/hoses/high-pressure-hose", destination: "/c/:token/equipment/instruments/hoses", statusCode: 301 },
      { source: "/s/oU4MBnOvNdTI6W7n3fNh", destination: "/deepsiam/equipment/instruments/hoses", statusCode: 301 },
    ];
  },
  async headers() {
    // Private screens and price/quote pages: never indexable, whatever the page itself says (also covers pages without a robots meta).
    // Deep Siam (/deepsiam, other /c/<token>) is intentionally not listed here.
    const noindex = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];
    const privateSources = [
      "/api/:path*", "/prices", "/prices/:path*", "/login", "/register/:path*", "/agent", "/agent/:path*", "/diary", "/diary/:path*",
      "/messages", "/messages/:path*", "/messages-access", "/messages-access/:path*", "/statistics", "/statistics/:path*",
      "/package-quotes", "/package-quotes/:path*", "/quotes", "/quotes/:path*", "/agent-codes", "/agent-codes/:path*", "/catalog-prices", "/catalog-prices/:path*",
      "/settings", "/settings/:path*", "/activity", "/activity/:path*", "/calendar", "/calendar/:path*", "/folders", "/folders/:path*",
      // logged-in agents area; the catalog images under /sochnim/img etc. stay indexable
      "/sochnim", "/sochnim/:path((?!img/|dt-img/|routes-img/|logo|header-desert-sea|deep-tours-logo).*)",
    ];
    return privateSources.map(source => ({ source, headers: noindex }));
  },
  images: {
    unoptimized: true, // So NextJS doesn't cache images and bill you for it
    remotePatterns: [
      {
        protocol: "https",
        hostname: "storage.googleapis.com",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
      {
        protocol: "https",
        hostname: "*.public.blob.vercel-storage.com",
      },
    ],
  },
};

export default nextConfig;
