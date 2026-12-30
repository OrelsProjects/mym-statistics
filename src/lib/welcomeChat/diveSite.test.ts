import assert from "node:assert/strict";
import test from "node:test";
import { diveSiteAnswer, DIVE_DEPTH_AND_ONE_STAR, DIVE_SITE_REPLY } from "./diveSite";
import { LAST_DIVE_QUESTION, REFRESHER_URLS } from "./lastDive";
import { answerWelcome, type ChatTurn } from "./reply";

const NOW = new Date("2026-12-16T07:39:00Z");
const lookup = async () => ({ ok: false }) as never;

test("the depth and one-star sentence stays in one editable constant", () => {
  assert.equal(
    DIVE_DEPTH_AND_ONE_STAR,
    "חשוב לציין: הצלילה הראשונה ביום היא ל-30 מטר, השנייה ל-20 מטר והשלישית ל-10 מטר. צוללי כוכב ראשון יכולים להזמין רק מהצלילה השנייה ביום.",
  );
  assert.match(DIVE_SITE_REPLY, /אנחנו לא מחליטים מראש/);
  assert.match(DIVE_SITE_REPLY, /30 מטר/);
  assert.match(DIVE_SITE_REPLY, /20 מטר/);
  assert.match(DIVE_SITE_REPLY, /10 מטר/);
  assert.match(DIVE_SITE_REPLY, /רק מהצלילה השנייה ביום/);
  assert.doesNotMatch(DIVE_SITE_REPLY, /רק מהצלילה הראשונה ביום/);
  assert.ok(DIVE_SITE_REPLY.includes(DIVE_DEPTH_AND_ONE_STAR));
});

test("where we dive answers with the owner wording and asks for the last dive", async () => {
  for (const q of ["לאן צוללים?", "איפה צוללים?", "באיזה אתר?", "which dive site"]) {
    const reply = diveSiteAnswer([{ role: "user", content: q }], NOW);
    assert.ok(reply, q);
    assert.ok(reply!.startsWith(DIVE_SITE_REPLY), q);
    assert.match(reply!, /הצלילה האחרונה/, q);
  }
  const viaRules = await answerWelcome([{ role: "user", content: "לאן צוללים?" }], lookup, NOW);
  assert.equal(viaRules, DIVE_SITE_REPLY + " " + LAST_DIVE_QUESTION);
});

test("where we dive after a recent last dive skips the refresher", () => {
  const history: ChatTurn[] = [
    { role: "user", content: "צללתי לפני חודשיים" },
    { role: "user", content: "לאן צוללים?" },
  ];
  assert.equal(diveSiteAnswer(history, NOW), DIVE_SITE_REPLY);
});

test("where we dive after more than half a year adds the refresher link", () => {
  const history: ChatTurn[] = [
    { role: "user", content: "צללתי לפני שנה" },
    { role: "assistant", content: "אפשר להמשיך." },
    { role: "user", content: "לאן צוללים?" },
  ];
  const reply = diveSiteAnswer(history, NOW);
  assert.ok(reply);
  assert.ok(reply!.startsWith(DIVE_SITE_REPLY));
  assert.match(reply!, /חוק/);
  assert.match(reply!, new RegExp(REFRESHER_URLS.basic.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
});
