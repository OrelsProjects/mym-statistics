import assert from "node:assert/strict";
import test from "node:test";
import { answerWelcome, type ChatTurn } from "./reply";
import { knowledgeDocs } from "./knowledge";
import { siteAnswer, SITE_UNKNOWN } from "./siteAnswer";

const NOW = new Date("2026-12-16T07:39:00Z");
const lookup = async () => ({ ok: false }) as const;
const user = (content: string): ChatTurn[] => [{ role: "user", content }];

test("knowledge base is built from public site content", () => {
  const docs = knowledgeDocs();
  assert.ok(docs.length > 500);
  assert.ok(docs.some(d => d.section === "לינה"));
  assert.ok(docs.some(d => d.section === "אטרקציות"));
  assert.ok(!docs.some(d => d.title.trim() === "לינה מיטל איזנברג"));
});

test("free-form site questions are answered from site content", async () => {
  assert.match(await answerWelcome(user("כמה עולה קורס צלילה?"), lookup, NOW), /קורס צלילה/);
  assert.match(await answerWelcome(user("אילו טיולי ג'יפים יש?"), lookup, NOW), /ג'יפים|ג׳יפים/);
  assert.match(await answerWelcome(user("יש לכם לינה לזוגות?"), lookup, NOW), /0542444505\.com\/lodging/);
  assert.match(await answerWelcome(user("כמה עולה ביטוח צלילה?"), lookup, NOW), /ביטוח/);
});

test("unknown or off-topic questions say so and offer the phone", async () => {
  assert.equal(siteAnswer("מה מזג האוויר מחר?"), null);
  assert.equal(await answerWelcome(user("מה מזג האוויר מחר?"), lookup, NOW), SITE_UNKNOWN);
});

test("built-in dive answers are unchanged", async () => {
  assert.match(await answerWelcome(user("כמה עולה צלילת היכרות?"), lookup, NOW), /צלילת היכרות באילת קצרה/);
  assert.match(await answerWelcome(user("מי את?"), lookup, NOW), /אני איציק/);
});
