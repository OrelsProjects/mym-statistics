import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { englishCoreHePaths, englishCheckoutUrl } from "@/lib/deepsiamEnPaths";
import { getProductByPath } from "../catalog";

const INSURANCE: Record<string, string> = {
  "1795": "https://insurance.idive.co.il/Insurance/Buy?agentid=21627&onlyOneInsurance=1533",
  "1798": "https://insurance.idive.co.il/Insurance/Buy?agentid=21627&onlyOneInsurance=1560",
  "1799": "https://insurance.idive.co.il/Insurance/Buy?agentid=21627&onlyOneInsurance=1562",
  "1800": "https://insurance.idive.co.il/Insurance/Buy?agentid=21627&onlyOneInsurance=1531",
  "1801": "https://insurance.idive.co.il/Insurance/Buy?agentid=21627&onlyOneInsurance=1532",
};
const LODGING = "https://frame1.hotelpms.io/BookingFrameClient/hotel/20C6E5743A6C0F557D420F76738BAF43/6373bb8a-5622-4976-87ff-a3717a322943/book/rooms";

function hebrewCheckoutUrl(path: string): string | null {
  const product = getProductByPath(path);
  if (!product) return null;
  if ((product.categories ?? []).includes("/deepsiam/promotions/lina-pratit")) return LODGING;
  return INSURANCE[product.id] ?? `${product.source}?execute=addToCart`;
}

describe("English Deep Siam checkout URLs", () => {
  it("maps deepsiam.co.il/he purchase links to /en and leaves other checkout hosts unchanged", () => {
    assert.equal(
      englishCheckoutUrl("https://deepsiam.co.il/he/scuba-diving/diving-with-instructor/Introductory/full-intro.html?execute=addToCart"),
      "https://deepsiam.co.il/en/scuba-diving/diving-with-instructor/Introductory/full-intro.html?execute=addToCart",
    );
    assert.equal(
      englishCheckoutUrl("https://insurance.idive.co.il/Insurance/Buy?agentid=21627&onlyOneInsurance=1533"),
      "https://insurance.idive.co.il/Insurance/Buy?agentid=21627&onlyOneInsurance=1533",
    );
    assert.equal(englishCheckoutUrl(LODGING), LODGING);
  });

  it("emits English deepsiam.co.il checkout links for core products and keeps Hebrew source URLs on /he/", () => {
    let mapped = 0;
    for (const path of englishCoreHePaths()) {
      const hebrew = hebrewCheckoutUrl(path);
      if (!hebrew) continue;
      if (hebrew.includes("deepsiam.co.il/he/")) {
        assert.match(hebrew, /^https:\/\/deepsiam\.co\.il\/he\//, path);
        const english = englishCheckoutUrl(hebrew);
        assert.match(english, /^https:\/\/deepsiam\.co\.il\/en\//, path);
        assert.equal(english.includes("/he/"), false, path);
        mapped++;
      } else {
        assert.equal(englishCheckoutUrl(hebrew), hebrew, path);
      }
    }
    assert.equal(mapped > 90, true);
  });

  it("uses the English checkout mapper only on English Deep Siam views", () => {
    const english = readFileSync("src/app/(content)/deepsiam/en/views.tsx", "utf8");
    const hebrew = readFileSync("src/app/(content)/deepsiam/views.tsx", "utf8");
    assert.match(english, /englishCheckoutUrl\(cartUrl\(p\)\)/);
    assert.equal(hebrew.includes("englishCheckoutUrl"), false);
    assert.match(hebrew, /href=\{cartUrl\(p\)\}/);
  });
});
