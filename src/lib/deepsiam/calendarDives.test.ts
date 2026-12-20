import assert from "node:assert/strict";
import test from "node:test";
import { bookingActionsBody, isReadOnlyBookingBody } from "@/lib/welcomeChat/publicAvailability";
import { clearDiveCalendarCacheForTests, eachDate, loadDiveAvailability, validDiveRange } from "./calendarDives";

test("dive range stays within a polite upcoming window", () => {
  assert.equal(validDiveRange("2026-12-20", "2026-12-31", "2026-12-20"), true);
  assert.equal(validDiveRange("2026-12-20", "2027-03-01", "2026-12-20"), false);
  assert.equal(validDiveRange("2026-12-31", "2026-12-20", "2026-12-20"), false);
  assert.deepEqual(eachDate("2026-12-30", "2027-01-01"), ["2026-12-30", "2026-12-31", "2027-01-01"]);
});

test("calendar dive reads stay on the public BookingActions body", () => {
  const body = bookingActionsBody("1186", "2026-12-21");
  assert.equal(isReadOnlyBookingBody(body), true);
  assert.match(body, /Display=BookingActions/);
  assert.match(body, /Time=/);
  assert.doesNotMatch(body, /Action=|SUBMIT_CONFIG|saveCapacity/);
});

test("loads open times for the three public dive products", async () => {
  clearDiveCalendarCacheForTests();
  const fetchImpl = async (input: string, init?: RequestInit) => {
    if (String(input).includes("/he/Home/product/")) {
      return new Response(`<input name="ActivityDate" value="2026-12-20"/><div id="RequestedTime_wrapper"><span class="OButton" data-value="09:00">09:00</span></div>`, {
        status: 200,
        headers: { "set-cookie": "sid=1" },
      });
    }
    const body = String(init?.body ?? "");
    assert.equal(isReadOnlyBookingBody(body), true);
    const params = new URLSearchParams(body);
    const date = params.get("Date");
    const time = params.get("Time") || "";
    if (date === "2026-12-20") {
      return new Response(JSON.stringify({
        Result: `<input id="RequestedDate" value="${date}"/><div id="RequestedTime_wrapper"><input id="RequestedTime" value="09:00"/><span class="OButton OBSelected" data-value="09:00">09:00</span></div>`,
      }), { status: 200, headers: { "content-type": "application/json" } });
    }
    const selected = time || "11:00";
    return new Response(JSON.stringify({
      Result: `<input id="RequestedDate" value="${date}"/><span class="ResSpaceLeft">מקומות נותרו: 4</span><div id="RequestedTime_wrapper"><input id="RequestedTime" value="${selected}"/><span class="OButton OBSelected" data-value="11:00">11:00</span><span class="OButton OBDisabled" data-value="13:00">13:00</span></div>`,
    }), { status: 200, headers: { "content-type": "application/json" } });
  };
  const data = await loadDiveAvailability("2026-12-20", "2026-12-21", new Date("2026-12-20T08:00:00Z"), fetchImpl);
  assert.equal(data.synced, true);
  assert.equal(data.days.length, 6);
  assert.deepEqual(data.days.find(d => d.activity === "intro" && d.date === "2026-12-20")?.times, ["09:00"]);
  assert.deepEqual(data.days.find(d => d.activity === "intro" && d.date === "2026-12-20")?.slots, [{ time: "09:00", free: null }]);
  assert.deepEqual(data.days.find(d => d.activity === "guided" && d.date === "2026-12-21")?.times, ["11:00"]);
  assert.deepEqual(data.days.find(d => d.activity === "guided" && d.date === "2026-12-21")?.slots, [{ time: "11:00", free: 4 }]);
});
