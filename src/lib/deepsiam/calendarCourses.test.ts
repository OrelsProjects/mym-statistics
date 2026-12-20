import assert from "node:assert/strict";
import test from "node:test";
import { bookingActionsBody, isReadOnlyBookingBody } from "@/lib/welcomeChat/publicAvailability";
import { COURSE_PRODUCTS, clearCourseCalendarCacheForTests, loadCourseAvailability } from "./calendarCourses";

test("course calendar reads stay on public BookingActions", () => {
  const body = bookingActionsBody(COURSE_PRODUCTS.ow1, "2026-12-27", "08:30");
  assert.equal(isReadOnlyBookingBody(body), true);
  assert.match(body, /Display=BookingActions/);
  assert.doesNotMatch(body, /Action=|SUBMIT_CONFIG|saveCapacity/);
});

test("course pages keep times and omit a remaining-spots count SCUBACLOUD did not give", async () => {
  clearCourseCalendarCacheForTests();
  const fetchImpl = async (input: string, init?: RequestInit) => {
    if (String(input).includes("/he/Home/product/")) {
      return new Response(
        `<input name="ActivityDate" value="2026-12-20"/><span class="ResSpaceLeft">עדיין יש מקום!</span><div id="RequestedTime_wrapper"><input id="RequestedTime" value="08:30"/><span class="OButton OBSelected" data-value="08:30">08:30</span></div>`,
        { status: 200 },
      );
    }
    const body = String(init?.body ?? "");
    assert.equal(isReadOnlyBookingBody(body), true);
    const date = new URLSearchParams(body).get("Date");
    return new Response(
      JSON.stringify({
        Result: `<input id="RequestedDate" value="${date}"/><span class="ResSpaceLeft">עדיין יש מקום!</span><div id="RequestedTime_wrapper"><input id="RequestedTime" value="08:30"/><span class="OButton OBSelected" data-value="08:30">08:30</span></div>`,
      }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  };
  const data = await loadCourseAvailability(
    "2026-12-27",
    "2026-12-27",
    new Date("2026-12-20T08:00:00Z"),
    fetchImpl,
    [{ k: "ow1", s: "2026-12-27", e: "2026-12-31" }],
  );
  assert.equal(data.synced, true);
  assert.deepEqual(data.days, [{ k: "ow1", date: "2026-12-27", times: ["08:30"], slots: [{ time: "08:30", free: null }] }]);
});
