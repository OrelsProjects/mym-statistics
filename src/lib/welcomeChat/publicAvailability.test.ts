import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  bookingActionsBody,
  clearAvailabilityCacheForTests,
  isReadOnlyBookingBody,
  lookupPublicAvailability,
  parsePublicSignupHtml,
} from "./publicAvailability";

const TODAY = `<div id="SignupDynamicTimeSelector" data-type="TYPE_INTRO">
<span class="ResSpaceLeft">מקומות נותרו: 1</span>
<input type="hidden" name="ActivityDate" value="2026-12-16"/>
<div class="selButtons" id="RequestedTime_wrapper"><input type='hidden' id='RequestedTime' value='12:45' name='RequestedTime'>
<span value="12:45" class="OButton OBSelected " data-value="12:45">12:45</span>
</div><script>if (Handle.hasClass('OBDisabled')) return;</script></div>`;

const TOMORROW = `<input type="hidden" name="RequestedDate" value="2026-12-17" id="RequestedDate"/>
<div id="SignupDynamicTimeSelector"><span class="ResSpaceLeft">מקומות נותרו: 2</span>
<div class="selButtons" id="RequestedTime_wrapper"><input type='hidden' id='RequestedTime' value='10:45'>
<span class="OButton OBSelected" data-value="10:45">10:45</span>
<span class="OButton" data-value="11:45">11:45</span>
<span class="OButton OBDisabled" data-value="13:45">13:45</span>
</div></div>`;

const SOLD_OUT = `<input id="RequestedDate" value="2026-12-16"/>
<div class="notAvailableForSelectedDate storeAlert">לא נותרו מקומות פנויים בתאריך הנבחר אנא בחרו תאריך אחר</div>`;

describe("public signup availability", { concurrency: 1 }, () => {
test("parses the preselected free count and ignores the script's OBDisabled", () => {
  const parsed = parsePublicSignupHtml(TODAY);
  assert.equal(parsed.date, "2026-12-16");
  assert.equal(parsed.soldOut, false);
  assert.deepEqual(parsed.times, [{ time: "12:45", free: 1 }]);
});

test("parses open times and skips a disabled button", () => {
  const parsed = parsePublicSignupHtml(TOMORROW);
  assert.equal(parsed.date, "2026-12-17");
  assert.deepEqual(parsed.times, [
    { time: "10:45", free: 2 },
    { time: "11:45", free: null },
  ]);
});

test("recognises a sold-out public day", () => {
  const parsed = parsePublicSignupHtml(SOLD_OUT);
  assert.equal(parsed.soldOut, true);
  assert.deepEqual(parsed.times, []);
});

test("the date request never submits a booking", () => {
  const body = bookingActionsBody("1186", "2026-12-17");
  assert.equal(isReadOnlyBookingBody(body), true);
  assert.match(body, /Display=BookingActions/);
  assert.match(body, /Time=/);
  assert.equal(new URLSearchParams(body).get("Time"), "");
  const timed = bookingActionsBody("1186", "2026-12-17", "10:45");
  assert.equal(isReadOnlyBookingBody(timed), true);
  assert.equal(new URLSearchParams(timed).get("Time"), "10:45");
  assert.doesNotMatch(timed, /Action=|SUBMIT_CONFIG|saveCapacity/);
  assert.doesNotMatch(body, /Action=/);
  assert.doesNotMatch(body, /SUBMIT_CONFIG/);
  assert.doesNotMatch(body, /saveCapacity/);
});

test("today is read from the public page without a second request", async () => {
  clearAvailabilityCacheForTests();
  let posts = 0;
  const fetchImpl = async (_url: string, init?: RequestInit) => {
    if ((init?.method || "GET") === "POST") posts += 1;
    return new Response(TODAY, { status: 200 });
  };
  const result = await lookupPublicAvailability("intro", "2026-12-16", new Date("2026-12-16T07:39:00Z"), fetchImpl);
  assert.equal(posts, 0);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.deepEqual(result.times, [{ time: "12:45", free: 1 }]);
  assert.match(result.sourceUrl, /\/he\/Home\/product\/1186\/$/);
});

test("another date uses the read-only date request and drops a started slot", async () => {
  clearAvailabilityCacheForTests();
  const bodies: string[] = [];
  const fetchImpl = async (url: string, init?: RequestInit) => {
    if ((init?.method || "GET") === "POST") {
      bodies.push(String(init?.body || ""));
      assert.match(url, /\/fetch$/);
      return new Response(JSON.stringify({ Result: TOMORROW }), { status: 200 });
    }
    return new Response(TODAY, { status: 200 });
  };
  const result = await lookupPublicAvailability("intro", "2026-12-17", new Date("2026-12-17T09:00:00Z"), fetchImpl);
  assert.equal(bodies.length, 1);
  assert.equal(isReadOnlyBookingBody(bodies[0]), true);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.allPassed, false);
  assert.deepEqual(result.times.map(slot => slot.time), ["11:45"]);
});

test("a failed lookup is a failure, not an empty day", async () => {
  clearAvailabilityCacheForTests();
  const fetchImpl = async () => {
    throw new Error("down");
  };
  const result = await lookupPublicAvailability("guided", "2026-12-16", new Date("2026-12-16T07:39:00Z"), fetchImpl);
  assert.deepEqual(result, { ok: false });
});
});
