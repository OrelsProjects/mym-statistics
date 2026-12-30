import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  CANCELLATION_MESSAGE_BODY,
  CANCELLATION_MESSAGE_ICON,
  CANCELLATION_MESSAGE_SHORT_TITLE,
  CANCELLATION_MESSAGE_TITLE,
} from "./cancellationMessage";
import { isWebsiteIconCode } from "./messageIconCode";

test("cancellation WhatsApp message is Hebrew, titled תנאי ביטול, and keeps the icon out of short_title", () => {
  assert.equal(CANCELLATION_MESSAGE_TITLE, "תנאי ביטול");
  assert.equal(CANCELLATION_MESSAGE_SHORT_TITLE, "תנאי ביטול");
  assert.equal(isWebsiteIconCode(CANCELLATION_MESSAGE_SHORT_TITLE), false);
  assert.equal(CANCELLATION_MESSAGE_ICON, "img:cancellation");
  assert.match(CANCELLATION_MESSAGE_BODY, /קורס צלילה/);
  assert.match(CANCELLATION_MESSAGE_BODY, /קבוצות/);
  assert.match(CANCELLATION_MESSAGE_BODY, /רקפת ובאגס/);
  assert.match(CANCELLATION_MESSAGE_BODY, /ליבו/);
  const ensure = readFileSync("src/lib/ensureCancellationMessage.ts", "utf8");
  assert.match(ensure, /iconCode: CANCELLATION_MESSAGE_ICON/);
  assert.match(ensure, /shortTitle: CANCELLATION_MESSAGE_SHORT_TITLE/);
});
