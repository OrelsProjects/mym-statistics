import test from "node:test";
import assert from "node:assert/strict";
import {
  activityAnswer,
  groundActivityReply,
  jeepAnswer,
  jeepDurationAnswer,
  snorkelActivityAnswer,
} from "./activityAnswers";
import { knowledgeDocs } from "./knowledge";
import { retrievalContext } from "./retrieve";
import { focusedSiteAnswer } from "./siteAnswer";
import { retrieveSite } from "./retrieve";
import { answerWelcome } from "./reply";

const lookup = async () => ({ ok: false }) as never;
const user = (content: string) => [{ role: "user" as const, content }];

test("a two-hour jeep question quotes the conquest route consumer price", async () => {
  const q = "יש טיול ג'יפים של שעתיים?";
  const a = jeepDurationAnswer(q);
  assert.ok(a);
  assert.match(a!, /תוואי מבצע כיבוש אילת/);
  assert.match(a!, /כשעתיים/);
  assert.match(a!, /₪2,156 לג'יפ \(עד 7 אנשים\)/);
  assert.match(a!, /eilat-conquest-route/);
  assert.doesNotMatch(a!, /לאדם|₪190|₪308|גשרון/);
  assert.equal(await answerWelcome(user(q), lookup), a);
  assert.equal(focusedSiteAnswer(q), a);
});

test("a three-hour jeep question quotes the live-bar consumer price", () => {
  const a = jeepDurationAnswer("יש טיול ג'יפים של שלוש שעות?");
  assert.ok(a);
  assert.match(a!, /חי בר/);
  assert.match(a!, /₪3,500 לג'יפ \(עד 7 אנשים\)/);
  assert.match(a!, /jeep-tour-with-live-bar/);
  assert.doesNotMatch(a!, /לאדם|₪271/);
});

test("existing jeep durations quote the consumer price per jeep", () => {
  const hour = jeepDurationAnswer("יש טיול ג'יפים של שעה?");
  assert.ok(hour);
  assert.match(hour!, /₪1,001 לג'יפ \(עד 7 אנשים\)/);
  assert.match(hour!, /one-hour-jeep-tour-in-eilat/);
  const ninety = jeepDurationAnswer("כמה עולה ג'יפ שעה וחצי?");
  assert.match(ninety!, /₪1,990 לג'יפ \(עד 7 אנשים\)/);
  assert.match(ninety!, /jeep-tour-eilat-90-min/);
  const four = jeepDurationAnswer("טיול ג'יפים 4 שעות");
  assert.match(four!, /₪3,500 לג'יפ \(עד 7 אנשים\)/);
  assert.match(four!, /jeep-tour-eilat-4-hours/);
  assert.doesNotMatch(`${hour}\n${ninety}\n${four}`, /לאדם|₪143|₪190|₪271/);
});

test("a general jeep price question lists consumer prices per jeep", async () => {
  const q = "כמה עולה טיול ג'יפים?";
  const a = jeepAnswer(q);
  assert.ok(a);
  assert.match(a!, /₪1,001 לג'יפ \(עד 7 אנשים\)/);
  assert.match(a!, /₪1,990 לג'יפ \(עד 7 אנשים\)/);
  assert.match(a!, /₪2,156 לג'יפ \(עד 7 אנשים\)/);
  assert.match(a!, /₪3,500 לג'יפ \(עד 7 אנשים\)/);
  assert.match(a!, /₪9,800 לג'יפ \(עד 7 אנשים\)/);
  assert.match(a!, /eilat-conquest-route/);
  assert.doesNotMatch(a!, /לאדם|₪143|₪190|₪271|₪308|₪448|₪1400/);
  assert.equal(activityAnswer(q), a);
  assert.equal(await answerWelcome(user(q), lookup), a);
});

test("red canyon jeep for 4 people stays a jeep price, not a per-person total", async () => {
  const q = "כמה עולה הקניון האדום בג'יפ ל-4 אנשים?";
  const a = jeepAnswer(q);
  assert.ok(a);
  assert.match(a!, /₪210 לג'יפ \(עד 7 אנשים\)/);
  assert.match(a!, /red-canyon-jeep-hike/);
  assert.match(a!, /4 אנשים נכנסים בג'יפ אחד/);
  assert.doesNotMatch(a!, /₪840|210 \* 4/);
  assert.doesNotMatch(a!, /לאדם/);
  assert.equal(await answerWelcome(user(q), lookup), a);
});

test("indexed jeep prices are consumer prices per jeep, including the conquest route", () => {
  const jeepDocs = knowledgeDocs().filter(doc => /ג.?יפ|jeep|כיבוש אילת|conquest-route/i.test(`${doc.title} ${doc.url}`) && doc.price);
  assert.ok(jeepDocs.length >= 8);
  for (const doc of jeepDocs) {
    assert.match(doc.price!, /לג'יפ \(עד 7 אנשים\)/, doc.title);
    assert.doesNotMatch(doc.price!, /לאדם/, doc.title);
    assert.doesNotMatch(doc.text, /לאדם/, doc.title);
  }
  const ninety = jeepDocs.find(doc => /jeep-tour-eilat-90-min/.test(doc.url));
  assert.equal(ninety?.price, "₪1,990 לג'יפ (עד 7 אנשים)");
  const conquest = knowledgeDocs().find(doc => /eilat-conquest-route/.test(doc.url));
  assert.equal(conquest?.price, "₪2,156 לג'יפ (עד 7 אנשים)");
  const block = retrievalContext("כמה עולה ג'יפ שעה וחצי?");
  assert.match(block, /₪1,990 לג'יפ \(עד 7 אנשים\)/);
  assert.doesNotMatch(block, /₪190 לג'יפ|מחיר: ₪190/);
});

test("a jeep reply that prices the tour per person is replaced", () => {
  const q = "כמה עולה טיול ג'יפים?";
  const grounded = groundActivityReply("טיול ג'יפים עולה ₪190 לאדם.", q);
  assert.equal(grounded, jeepAnswer(q));
  assert.doesNotMatch(grounded, /לאדם|₪190/);
  assert.match(grounded, /₪1,990 לג'יפ \(עד 7 אנשים\)/);
});

test("an invented two-hour jeep reply is replaced with the conquest route", () => {
  const q = "יש טיול ג'יפים של שעתיים?";
  const invented = "כן, יש טיול ג'יפים של שעתיים בנחל גשרון.";
  const grounded = groundActivityReply(invented, q);
  assert.equal(grounded, jeepDurationAnswer(q));
  assert.doesNotMatch(grounded, /גשרון/);
  assert.match(grounded, /eilat-conquest-route/);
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
