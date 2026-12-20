import assert from "node:assert/strict";
import test from "node:test";
import {
  discoverInvoiceListPaths,
  formatInvoiceAmountIls,
  invoiceColumnsFromHeader,
  joinInvoiceItems,
  parseInvoiceDateKey,
  parseInvoiceItemsFromDetailHtml,
  parseInvoiceListHtml,
  selectLastInvoices,
} from "./deepDesertInvoices";

const header =
  '<tr class="ds-columns-row"><th>מספר</th><th>תאריך</th><th>שם</th><th>פריטים</th><th>סכום לתשלום</th><th>אתר</th></tr>';

function row(
  id: string,
  date: string,
  name: string,
  items: string,
  amount: string,
  site = "deep_desert",
): string {
  return `<tr class="light_row" data-item="${id}" data-site="${site}"><td>${id}</td><td>${date}</td><td>${name}</td><td>${items}</td><td>${amount}</td><td>${site}</td></tr>`;
}

test("invoiceColumnsFromHeader finds Hebrew name, items and amount columns", () => {
  const columns = invoiceColumnsFromHeader(`<table>${header}</table>`);
  assert.ok(columns);
  assert.equal(columns?.name, 2);
  assert.equal(columns?.items, 3);
  assert.equal(columns?.amount, 4);
});

test("parseInvoiceListHtml reads name, items and amount, and skips Deep Siam rows", () => {
  const html = `<table>${header}${row("11", "18.12.2026", "נועה כהן", "ספארי בוקר", "₪1,250.00")}${row(
    "12",
    "19.12.2026",
    "יוסי לוי",
    "לינה במדבר",
    "2,480",
    "deep_siam",
  )}</table>`;
  const rows = parseInvoiceListHtml(html);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].customerName, "נועה כהן");
  assert.equal(rows[0].items, "ספארי בוקר");
  assert.equal(rows[0].amountToPay, 1250);
});

test("selectLastInvoices sorts newest first and keeps 10", () => {
  const rows = Array.from({ length: 12 }, (_, i) => ({
    id: String(i + 1),
    customerName: `לקוח ${i + 1}`,
    items: "פריט",
    amountToPay: 100 + i,
    date: `${String(i + 1).padStart(2, "0")}.12.2026`,
    sortKey: parseInvoiceDateKey(`${String(i + 1).padStart(2, "0")}.12.2026`),
  }));
  const last = selectLastInvoices(rows, 10);
  assert.equal(last.length, 10);
  assert.equal(last[0].id, "12");
  assert.equal(last[9].id, "3");
  assert.equal(last[0].customerName, "לקוח 12");
});

test("parseInvoiceDateKey understands CMS day-first and ISO dates", () => {
  assert.ok(parseInvoiceDateKey("20.12.2026") > parseInvoiceDateKey("19.12.2026"));
  assert.ok(parseInvoiceDateKey("2026-12-20") > parseInvoiceDateKey("2026-12-19"));
  assert.equal(parseInvoiceDateKey(""), 0);
});

test("joinInvoiceItems and formatInvoiceAmountIls keep a clean Hebrew display", () => {
  assert.equal(joinInvoiceItems([" ג'יפ ", "ארוחת בוקר", "ג'יפ "]), "ג'יפ · ארוחת בוקר");
  assert.match(formatInvoiceAmountIls(1250), /1,250/);
  assert.match(formatInvoiceAmountIls(1250), /₪|ש"ח|ILS/);
});

test("parseInvoiceItemsFromDetailHtml reads line-item descriptions", () => {
  const html = `
    <table>
      <tr><th>תיאור</th><th>כמות</th><th>סכום</th></tr>
      <tr><td>טיול ג'יפים בנחל</td><td>2</td><td>800</td></tr>
      <tr><td>ארוחת בוקר במדבר</td><td>2</td><td>180</td></tr>
    </table>`;
  assert.equal(parseInvoiceItemsFromDetailHtml(html), "טיול ג'יפים בנחל · ארוחת בוקר במדבר");
});

test("discoverInvoiceListPaths finds Hebrew invoice menu links", () => {
  const html = `
    <a href="/he/CMS/Finances/Invoices/">חשבוניות</a>
    <a href="/he/CMS/DivingSchool/Reservations/">הזמנות</a>
    <a href="/he/CMS/Finances/Documents/">מסמכים</a>`;
  assert.deepEqual(discoverInvoiceListPaths(html), [
    "/he/CMS/Finances/Invoices/",
    "/he/CMS/Finances/Documents/",
  ]);
});
