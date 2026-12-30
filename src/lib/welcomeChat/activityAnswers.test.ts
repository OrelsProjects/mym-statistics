import test from "node:test";
import assert from "node:assert/strict";
import {
  activityAnswer,
  groundActivityReply,
  jeepDurationAnswer,
  snorkelActivityAnswer,
} from "./activityAnswers";
import { focusedSiteAnswer } from "./siteAnswer";
import { retrieveSite } from "./retrieve";
import { answerWelcome } from "./reply";

const lookup = async () => ({ ok: false }) as never;
const user = (content: string) => [{ role: "user" as const, content }];

test("a two-hour jeep tour is not invented; closest catalog tours are offered", async () => {
  const q = "יש טיול ג'יפים של שעתיים?";
  const a = jeepDurationAnswer(q);
  assert.ok(a);
  assert.match(a!, /אין טיול ג'יפים של שעתיים/);
  assert.match(a!, /שעה וחצי/);
  assert.match(a!, /₪190/);
  assert.match(a!, /jeep-tour-eilat-90-min/);
  assert.match(a!, /4 שעות/);
  assert.match(a!, /₪271/);
  assert.match(a!, /jeep-tour-eilat-4-hours/);
  assert.doesNotMatch(a!, /גשרון|שעתיים בנחל|יש טיול ג'יפים של שעתיים ב/);
  assert.equal(await answerWelcome(user(q), lookup), a);
  assert.equal(focusedSiteAnswer(q), a);
});

test("a three-hour jeep tour is also missing from the catalog", () => {
  const a = jeepDurationAnswer("יש טיול ג'יפים של שלוש שעות?");
  assert.ok(a);
  assert.match(a!, /אין טיול ג'יפים של שלוש שעות/);
  assert.match(a!, /jeep-tour-eilat-90-min/);
  assert.match(a!, /jeep-tour-eilat-4-hours/);
});

test("existing jeep durations quote the matching catalog product", () => {
  const hour = jeepDurationAnswer("יש טיול ג'יפים של שעה?");
  assert.ok(hour);
  assert.match(hour!, /₪143/);
  assert.match(hour!, /one-hour-jeep-tour-in-eilat/);
  const ninety = jeepDurationAnswer("כמה עולה טיול ג'יפים של שעה וחצי?");
  assert.match(ninety!, /₪190/);
  assert.match(ninety!, /jeep-tour-eilat-90-min/);
  const four = jeepDurationAnswer("טיול ג'יפים 4 שעות");
  assert.match(four!, /₪271/);
  assert.match(four!, /jeep-tour-eilat-4-hours/);
});

test("an invented two-hour jeep reply is replaced with the catalog answer", () => {
  const q = "יש טיול ג'יפים של שעתיים?";
  const invented = "כן, יש טיול ג'יפים של שעתיים בנחל גשרון.";
  const grounded = groundActivityReply(invented, q);
  assert.equal(grounded, jeepDurationAnswer(q));
  assert.doesNotMatch(grounded, /גשרון/);
});

test("snorkeling price questions prefer the activity, then the shop masks page", async () => {
  const q = "כמה עולה שנורקל?";
  const a = snorkelActivityAnswer(q);
  assert.ok(a);
  assert.match(a!, /סט ציוד שנירקול: ₪45 לאדם/);
  assert.match(a!, /snorkel-gear-set/);
  assert.match(a!, /0-10 משתתפים: ₪180/);
  assert.match(a!, /guided-snorkeling-0-10-participants/);
  assert.match(a!, /11-40 משתתפים: ₪84 לאדם/);
  assert.match(a!, /guided-snorkeling-11-40-participants/);
  assert.match(a!, /מעל 40 משתתפים: ₪63 לאדם/);
  assert.match(a!, /guided-snorkeling-for-over-40-participants/);
  assert.match(a!, /מסכות ושנורקלים נמכרים גם בחנות/);
  assert.match(a!, /diving-equipment\/masks/);
  assert.ok(a!.indexOf("snorkel-gear-set") < a!.indexOf("diving-equipment/masks"));
  assert.equal(activityAnswer(q), a);
  assert.equal(focusedSiteAnswer(q), a);
  assert.equal(await answerWelcome(user(q), lookup), a);
  assert.doesNotMatch(a!, /HOLLIS|Cressi|Mares/);
});

test("retriever ranks snorkeling activities above shop masks for שנורקל", () => {
  const hits = retrieveSite("כמה עולה שנורקל?", 6);
  assert.ok(hits.some(hit => /guided-snorkeling|snorkel-gear-set/.test(hit.url)));
  assert.ok(hits[0] && /guided-snorkeling|snorkel-gear-set/.test(hits[0].url), hits.map(hit => hit.title).join(" | "));
});

test("buying a snorkel mask still uses the shop", () => {
  assert.equal(snorkelActivityAnswer("כמה עולה מסכת שנורקל בחנות?"), null);
  const shop = focusedSiteAnswer("כמה עולה מסכת צלילה?");
  assert.ok(shop);
  assert.match(shop!, /diving-equipment\/masks/);
});
