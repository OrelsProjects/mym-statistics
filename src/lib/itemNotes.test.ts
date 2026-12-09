import assert from "node:assert/strict";
import test from "node:test";
import { itemNotesFromLines, mentionsRobin, pickRobinQuote, prefillNote, type RobinCandidate } from "./itemNotes";
import type { SavedLine } from "./savedQuotes";

const line = (p: Partial<SavedLine>): SavedLine => ({
  key: "k",
  itemId: "3236",
  name: "ג'יפ",
  note: "",
  qty: 1,
  price: 190,
  ...p,
});

test("item notes keep the last non-empty note per catalog id", () => {
  const notes = itemNotesFromLines([
    line({ itemId: "3236", note: "  איסוף  " }),
    line({ itemId: "3236", note: "איסוף מהמלון" }),
    line({ itemId: null, note: "חופשי" }),
    line({ itemId: "3238", note: "   " }),
    line({ itemId: "3447", note: "עד 10" }),
  ]);
  assert.deepEqual(notes, [
    { itemId: "3236", note: "איסוף מהמלון" },
    { itemId: "3447", note: "עד 10" },
  ]);
});

test("Robin seed prefers the newest saved quote over a newer draft", () => {
  const rows: RobinCandidate[] = [
    { id: "draft-new", status: "draft", clientName: "רובין תיירות", title: "", updatedAt: "2026-12-09T12:00:00.000Z", lines: [] },
    { id: "saved-old", status: "saved", clientName: "סוכן אחר", title: "רובין", updatedAt: "2026-12-01T00:00:00.000Z", lines: [] },
    { id: "saved-new", status: "saved", clientName: "רובין תיירות בע״מ", title: "הצעה", updatedAt: "2026-12-08T00:00:00.000Z", lines: [] },
  ];
  assert.equal(pickRobinQuote(rows)?.id, "saved-new");
  assert.equal(mentionsRobin("רובין תיירות"), true);
  assert.equal(mentionsRobin("דנה", "טיול"), false);
});

test("without a saved Robin quote, the newest draft is the seed", () => {
  const rows: RobinCandidate[] = [
    { id: "a", status: "draft", clientName: "רובין", title: "", updatedAt: "2026-12-01T00:00:00.000Z", lines: [] },
    { id: "b", status: "draft", clientName: "רובין תיירות", title: "", updatedAt: "2026-12-02T00:00:00.000Z", lines: [] },
  ];
  assert.equal(pickRobinQuote(rows)?.id, "b");
  assert.equal(pickRobinQuote([]), null);
});

test("prefill does not replace a note the user already typed", () => {
  assert.equal(prefillNote("", "איסוף", false), "איסוף");
  assert.equal(prefillNote("שלי", "איסוף", false), "שלי");
  assert.equal(prefillNote("", "איסוף", true), "");
  assert.equal(prefillNote("", undefined, false), "");
});
