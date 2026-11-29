import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  mapRequestedConversionCategories,
  mapRequestedIncomeCategories,
  parseCmsNumber,
  parseFinanceSummaryHtml,
  parseSuccessRate,
  previousInclusiveRange,
  previousYearToDateRange,
  terminalsWithActivity,
  yearToDateRange,
} from "./parseSummary";

const fixture = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "fixtures/summary-sample.html"),
  "utf8",
);

test("parseCmsNumber understands grouped ILS amounts", () => {
  assert.equal(parseCmsNumber("40,721"), 40721);
  assert.equal(parseCmsNumber("₪1,200.50"), 1200.5);
  assert.equal(parseCmsNumber(" 0 "), 0);
  assert.equal(parseCmsNumber(""), null);
});

test("parseSuccessRate normalizes percents to a 0-1 fraction", () => {
  assert.equal(parseSuccessRate("18%"), 0.18);
  assert.equal(parseSuccessRate("0%"), 0);
  assert.equal(parseSuccessRate("0.25"), 0.25);
  assert.equal(parseSuccessRate("67"), 0.67);
});

test("previousInclusiveRange is the same length ending the day before from", () => {
  assert.deepEqual(previousInclusiveRange("2026-11-29", "2026-11-29"), {
    from: "2026-11-28",
    to: "2026-11-28",
  });
  assert.deepEqual(previousInclusiveRange("2026-11-01", "2026-11-29"), {
    from: "2026-10-03",
    to: "2026-10-31",
  });
  assert.equal(previousInclusiveRange("2026-11-29", "2026-11-01"), null);
});

test("parseFinanceSummaryHtml reads KPIs, methods, terminals and conversion", () => {
  const parsed = parseFinanceSummaryHtml(fixture);
  assert.ok(parsed);
  assert.equal(parsed?.income, 40721);
  assert.equal(parsed?.receipts, 24788);
  assert.equal(parsed?.receivables, 4284);
  assert.deepEqual(
    parsed?.paymentMethods.map(m => [m.name, m.amount]),
    [
      ["העברה בנקאית", 4958],
      ["כ.אשראי", 19571],
      ["מזומן", 258],
      ["צ'ק", 0],
    ],
  );
  assert.equal(parsed?.terminals.length, 4);
  assert.equal(parsed?.terminals[1].name, "דלפק יבש");
  assert.equal(parsed?.terminals[1].amount, 13601);
  assert.equal(parsed?.conversion.calls, 3);
  assert.equal(parsed?.conversion.orders, 2);
  assert.equal(parsed?.conversion.orderValue, 1200.5);
  assert.equal(parsed?.conversion.tags.length, 3);
  const refresh = parsed?.conversion.tags.find(t => t.name === "רענון");
  assert.equal(refresh?.orders, 2);
  assert.equal(refresh?.successRate, 0.18);
  assert.equal(refresh?.value, 1200.5);
  assert.equal(parsed?.categories.length, 8);
  assert.equal(parsed?.categories[0].name, "בית ספר לצלילה");
  assert.equal(parsed?.categories[0].sales, 1301413);
  assert.equal(parsed?.categories[0].reservations, 1540518);
  assert.equal(parsed?.categories[7].name, "לינה");
  assert.equal(parsed?.categories[7].sales, 153865);
});

test("parseFinanceSummaryHtml rejects HTML without the KPI block", () => {
  assert.equal(parseFinanceSummaryHtml("<div>no data</div>"), null);
});

test("yearToDateRange is 1 January through today in Israel time", () => {
  assert.deepEqual(yearToDateRange(new Date("2026-11-29T18:00:00+02:00")), {
    from: "2026-01-01",
    to: "2026-11-29",
  });
});

test("previousYearToDateRange is the same span last year", () => {
  assert.deepEqual(previousYearToDateRange(new Date("2026-11-29T18:00:00+02:00")), {
    from: "2025-01-01",
    to: "2025-11-29",
  });
  assert.deepEqual(previousYearToDateRange(new Date("2024-02-29T12:00:00+02:00")), {
    from: "2023-01-01",
    to: "2023-02-28",
  });
});

test("terminalsWithActivity hides terminals with zero amount", () => {
  assert.deepEqual(
    terminalsWithActivity([
      { name: "דלפק יבש", amount: 13601 },
      { name: "אתר אינטרנט", amount: 0 },
      { name: "חנות צלילה", amount: 1018 },
    ]).map(t => t.name),
    ["דלפק יבש", "חנות צלילה"],
  );
});

test("mapRequestedIncomeCategories keeps the asked order and uses actually-sold amounts", () => {
  const parsed = parseFinanceSummaryHtml(fixture);
  const mapped = mapRequestedIncomeCategories(parsed?.categories || []);
  assert.deepEqual(
    mapped.map(c => [c.name, c.amount]),
    [
      ["בית ספר לצלילה", 1301413],
      ["צלילות עם מדריך", 1928999],
      ["השכרת ציוד צלילה", 445951],
      ["חנות צלילה", 1045772],
      ["שירותי מעבדה", 47432],
      ["מועדוני צרכנות", 61083],
      ["רופא צלילה", 13750],
    ],
  );
});

test("mapRequestedConversionCategories is null when tags are campaigns not product categories", () => {
  const parsed = parseFinanceSummaryHtml(fixture);
  const mapped = mapRequestedConversionCategories(parsed?.conversion || null);
  assert.equal(mapped.length, 7);
  assert.ok(mapped.every(c => c.amount === null && c.sourceName === null));
});

test("mapRequestedConversionCategories matches a tag only when the name is the same", () => {
  const mapped = mapRequestedConversionCategories({
    calls: 10,
    orders: 4,
    orderValue: 2000,
    tags: [
      { name: "בית ספר לצלילה", calls: 10, orders: 4, successRate: 0.4, value: 2000 },
      { name: "רענון", calls: 3, orders: 1, successRate: 0.33, value: 500 },
    ],
  });
  assert.equal(mapped[0].amount, 2000);
  assert.equal(mapped[0].calls, 10);
  assert.equal(mapped[0].orders, 4);
  assert.equal(mapped[0].sourceName, "בית ספר לצלילה");
  assert.equal(mapped[1].amount, null);
  assert.equal(mapped[6].amount, null);
});
