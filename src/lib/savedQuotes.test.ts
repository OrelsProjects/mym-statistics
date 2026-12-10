import assert from "node:assert/strict";
import test from "node:test";
import { matchesQuery, sanitizeDraft, searchBlob } from "./savedQuotes";

test("search finds a quote by customer, item, item note, and date text", () => {
  const d = sanitizeDraft({
    v: 1,
    number: "261209-1200",
    createdAt: "2026-12-09T10:00:00.000Z",
    title: "הצעת מחיר",
    client: { name: "דנה כהן", phone: "052-1112233", email: "" },
    agent: { name: "סוכן", phone: "", email: "" },
    dates: "12–14.1",
    notes: "תשלום מראש",
    lines: [{ key: "a", itemId: "3238", name: "טיול ג'יפים יום שלם", note: "איסוף מהמלון", qty: 1, price: 700 }],
  });
  assert.ok(d);
  const blob = searchBlob(d!);
  assert.equal(matchesQuery(blob, "דנה"), true);
  assert.equal(matchesQuery(blob, "052-111"), true);
  assert.equal(matchesQuery(blob, "יום שלם"), true);
  assert.equal(matchesQuery(blob, "איסוף"), true);
  assert.equal(matchesQuery(blob, "תשלום"), true);
  assert.equal(matchesQuery(blob, "12–14"), true);
  assert.equal(matchesQuery(blob, "אין כזה"), false);
});

test("item note is kept and trimmed, client prices are not invented", () => {
  const d = sanitizeDraft({
    lines: [{ name: "פריט", note: "  הערה  ", qty: 2, price: 700 }],
  });
  assert.equal(d?.lines[0].note, "הערה");
  assert.equal(d?.lines[0].price, 700);
});

test("participants (כמות משתתפים) is optional, a whole number from 1, and searchable", () => {
  assert.equal(sanitizeDraft({ lines: [] })?.participants, null);
  assert.equal(sanitizeDraft({ participants: "" })?.participants, null);
  assert.equal(sanitizeDraft({ participants: 0 })?.participants, null);
  assert.equal(sanitizeDraft({ participants: "12" })?.participants, 12);
  const d = sanitizeDraft({ participants: 25, lines: [] });
  assert.equal(matchesQuery(searchBlob(d!), "25 משתתפים"), true);
});
