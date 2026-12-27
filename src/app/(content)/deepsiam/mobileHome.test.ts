import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

const concept = readFileSync("src/app/(content)/deepsiam/DeepSiamConcept.tsx", "utf8");
const css = readFileSync("src/app/(content)/deepsiam/deepsiam.css", "utf8");
const bar = readFileSync("src/app/(content)/deepsiam/DeepSiamContactBar.tsx", "utf8");
const lang = readFileSync("src/app/(content)/deepsiam/LanguageSwitch.tsx", "utf8");
const english = readFileSync("src/app/(content)/deepsiam/en/views.tsx", "utf8");
const gear = readFileSync("src/components/agent/AgentCircle.tsx", "utf8");

describe("Deep Siam mobile home layout", () => {
  it("keeps the H1, search, share, attractions destination and contact links", () => {
    assert.match(concept, /<h1 className="ds-heading">\{heading\}<\/h1>/);
    assert.match(concept, /placeholder="חיפוש בכל הקטלוג"/);
    assert.match(concept, /data-testid="deepsiam-share"/);
    assert.match(concept, /href="\/" className="ds-attr-link"/);
    assert.match(concept, /אטרקציות באילת 360/);
    assert.match(bar, /https:\/\/wa\.me\/972542444505/);
    assert.match(bar, /tel:0542444505/);
    assert.match(bar, /site-chat-open/);
    assert.match(bar, /\/images\/itzik-avatar\.jpg/);
    assert.match(bar, />AI</);
  });

  it("uses a mobile header with home, flag language switch and gear menu", () => {
    assert.match(concept, /aria-label="חזרה לעמוד הראשי"/);
    assert.match(concept, /appearance="flag"/);
    assert.match(concept, /variant="gear"/);
    assert.match(lang, /CombinedEnglishFlag|ds-flag-uk/);
    assert.match(lang, /IsraelFlag|ds-flag-il/);
    assert.match(gear, /variant\?: "row" \| "stack" \| "gear"/);
    assert.match(gear, /מצב מנהל/);
    assert.match(gear, /מסכי צוות/);
    assert.match(gear, /כניסת סוכן/);
  });

  it("limits the redesign to the phone breakpoint and leaves /ipad alone", () => {
    assert.match(css, /@media \(max-width: 820px\)/);
    assert.match(css, /body:has\(\.ds-concept\) > \.home-return/);
    assert.doesNotMatch(css, /\/ipad/);
    assert.match(english, /appearance="flag"/);
    assert.match(english, /Back to home/);
    assert.match(english, /DeepSiamContactBar locale="en"/);
  });
});
