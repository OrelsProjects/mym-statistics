
import test from "node:test";
import assert from "node:assert/strict";
import { courseRequestAnswer } from "./courseRequest";

const now = new Date("2026-12-16T10:00:00Z");

test("navigation booking conversation: date in range and bare day", async () => {
  const h: { role: "user" | "assistant"; content: string }[] = [{ role: "user", content: "רוצה להזמין התמחות ניווט" }];
  const a1 = await courseRequestAnswer(h, now);
  assert.ok(a1 && a1.includes("תרצו להזמין?") && !a1.includes("שלום"));
  h.push({ role: "assistant", content: a1! }, { role: "user", content: "רוצה ב 2/1/27" });
  const a2 = await courseRequestAnswer(h, now);
  assert.ok(a2 && /אין התמחות/.test(a2) && a2.includes("תרצו להזמין?"));
  h.push({ role: "assistant", content: a2! }, { role: "user", content: "אפשר להזמין ל 3" });
  const a3 = await courseRequestAnswer(h, now);
  assert.ok(a3 && a3.startsWith("כן,") && a3.includes("3.1.2027"));
});

test("last day of a range counts as available", async () => {
  const a = await courseRequestAnswer([{ role: "user", content: "רוצה להזמין התמחות ניווט" }, { role: "assistant", content: "x" }, { role: "user", content: "אפשר ב 4/1/27?" }], now);
  assert.ok(a && a.startsWith("כן,"));
});
