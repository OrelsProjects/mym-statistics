import assert from "node:assert/strict";
import test from "node:test";
import {
  columnIndexFromHeader,
  nextSundays,
  parseReservationRows,
  summarizeSunday,
  sundaysWithinDaysAhead,
} from "./courseOrders";

test("nextSundays starts at the coming Sunday", () => {
  assert.deepEqual(nextSundays("2026-11-30"), [
    "2026-12-06",
    "2026-12-13",
    "2026-12-20",
    "2026-12-27",
    "2027-01-03",
  ]);
  assert.equal(nextSundays("2026-12-06", 1)[0], "2026-12-06");
});

test("sundaysWithinDaysAhead keeps only Sundays in today through +14 Israel days", () => {
  assert.deepEqual(sundaysWithinDaysAhead("2026-12-20"), [
    "2026-12-20",
    "2026-12-27",
    "2027-01-03",
  ]);
  assert.deepEqual(sundaysWithinDaysAhead("2026-12-21"), [
    "2026-12-27",
    "2027-01-03",
  ]);
  assert.deepEqual(sundaysWithinDaysAhead("2026-12-19"), [
    "2026-12-20",
    "2026-12-27",
  ]);
  assert.deepEqual(sundaysWithinDaysAhead("2026-11-30"), [
    "2026-12-06",
    "2026-12-13",
  ]);
});

test("parses rows and skips cancelled orders", () => {
  const header =
    '<tr class="ds-columns-row to-copy-columns"><th class="checkers_col"></th><th data-column="color"></th><th data-column="Id">מספר הזמנה</th><th>סוג הפעילות</th><th>שם</th><th>תאריך</th><th>מצב הזמנה</th></tr>';
  const row = (id: string, act: string, date: string, status: string) =>
    `<tr class="light_row" data-item="${id}"><td></td><td></td><td><span>${id}</span></td><td><span>${act}</span></td><td>x</td><td>${date}</td><td><span>${status}</span></td></tr>`;
  const html = `<table>${header}${row("1", "קורס OW", "06.12.26", "פעיל")}${row("2", "קורס OW", "06.12.26", "מבוטל")}${row("3", "חבילת OW + AA", "06.12.26", "שובץ")}${row("3", "חבילת OW + AA", "06.12.26", "שובץ")}</table>`;
  const index = columnIndexFromHeader(html);
  assert.ok(index);
  const rows = parseReservationRows(html, index!);
  assert.equal(rows.length, 4);
  const sum = summarizeSunday("2026-12-06", rows);
  assert.equal(sum.count, 2);
  assert.equal(sum.cancelled, 1);
  assert.deepEqual(sum.courses.map(c => c.count), [1, 1]);
});
