import assert from "node:assert/strict";
import test from "node:test";
import { whatsappShareUrl } from "./messageShare";

test("whatsapp share URL has no recipient and encodes the text", () => {
  const url = whatsappShareUrl("שלום איציק\nשורה 2");
  assert.equal(url.startsWith("https://wa.me/?text="), true);
  assert.equal(url.includes("972"), false);
  assert.equal(url.includes("phone"), false);
  assert.equal(decodeURIComponent(url.slice("https://wa.me/?text=".length)), "שלום איציק\nשורה 2");
});

test("empty text still produces a picker URL", () => {
  assert.equal(whatsappShareUrl(""), "https://wa.me/?text=");
});
