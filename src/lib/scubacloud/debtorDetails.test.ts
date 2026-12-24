import assert from "node:assert/strict";
import test from "node:test";
import {
  detailsFromRow,
  findInvoiceModalTarget,
  mergeModalDetails,
  parseDebtorDetailsRowsHtml,
  parseInvoiceModalHtml,
  selectOpenDebtorDetails,
} from "./debtorDetails";
import { selectOpenDebtors, parseDebtorRowsHtml, summarizeDebtors } from "./debtors";

const header = `<tr class="ds-columns-row">
  <th>מספר חשבון</th><th>נוצר</th><th>פרטי חשבון</th><th>שם הלקוח</th>
  <th>הלקוח הגיע</th><th>חשבונית מס</th><th>סוכן</th><th>עדכון אחרון</th>
  <th>ברוטו</th><th>הנחות</th><th>מע"מ</th><th>שולם</th><th>הערות</th><th>יתרה</th>
</tr>`;

function row(opts: {
  id: string;
  created: string;
  name: string;
  items?: string;
  invoice?: string;
  arrived?: string;
  agent?: string;
  updated?: string;
  gross?: string;
  discounts?: string;
  vat?: string;
  paid?: string;
  notes?: string;
  balance: string;
  extraAttrs?: string;
  invoiceHtml?: string;
}): string {
  return `<tr class="light_row" data-item="${opts.id}" ${opts.extraAttrs || ""}>
    <td>${opts.id}</td><td>${opts.created}</td><td>${opts.items || "פריט"}</td><td>${opts.name}</td>
    <td>${opts.arrived ?? "כן"}</td><td>${opts.invoiceHtml || opts.invoice || "חשבונית 12"}</td>
    <td>${opts.agent || ""}</td><td>${opts.updated || opts.created}</td>
    <td>${opts.gross || opts.balance}</td><td>${opts.discounts ?? "0"}</td><td>${opts.vat ?? "0"}</td>
    <td>${opts.paid ?? "0"}</td><td>${opts.notes || ""}</td>
    <td>${opts.balance}</td>
  </tr>`;
}

test("parseDebtorDetailsRowsHtml keeps every available Receivables column", () => {
  const html = `<table>${header}${row({
    id: "801",
    created: "19.12.2026 14:20",
    name: "דנה לוי",
    items: "אטרקציית מדבר, הסעה",
    invoice: "1044",
    agent: "איציק",
    updated: "20.12.2026 09:00",
    gross: "10,000",
    discounts: "500",
    vat: "1,525",
    paid: "5,500",
    notes: "לתשלום עד סוף החודש",
    balance: "4500.00",
    invoiceHtml: `1044 <a href="/he/CMS/Finances/Invoice/1044.pdf">PDF</a>`,
  })}</table>`;
  const rows = parseDebtorDetailsRowsHtml(html);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].customerName, "דנה לוי");
  assert.equal(rows[0].items, "אטרקציית מדבר, הסעה");
  assert.equal(rows[0].invoiceNumber, "1044 PDF");
  assert.equal(rows[0].agent, "איציק");
  assert.equal(rows[0].gross, "10,000");
  assert.equal(rows[0].paidAmount, "5,500");
  assert.equal(rows[0].notes, "לתשלום עד סוף החודש");
  assert.equal(rows[0].status, "פתוח");
  assert.equal(rows[0].documentHref, "/he/CMS/Finances/Invoice/1044.pdf");
  const details = detailsFromRow(rows[0]);
  assert.equal(details.documentUrl, "/api/statistics/debtors/801/document");
  assert.equal(details.lineItems[0]?.description, "אטרקציית מדבר, הסעה");
});

test("selectOpenDebtorDetails keeps the same exclusion and open-balance rules as the list", () => {
  const html = `<table>${header}${row({
    id: "701",
    created: "20.12.2026",
    name: "דנה לוי",
    balance: "1000.00",
  })}${row({
    id: "702",
    created: "19.12.2026",
    name: "סיונוב ליאור שי",
    balance: "2500.00",
  })}${row({
    id: "703",
    created: "18.12.2026",
    name: "שולם כהן",
    balance: "שולם",
  })}</table>`;
  const details = selectOpenDebtorDetails(parseDebtorDetailsRowsHtml(html));
  const list = selectOpenDebtors(parseDebtorRowsHtml(html));
  assert.deepEqual(
    details.map(item => item.customerName),
    ["דנה לוי"],
  );
  assert.deepEqual(
    list.map(item => item.customerName),
    ["דנה לוי"],
  );
  assert.equal(summarizeDebtors(list).totalOpenBalance, 1000);
  assert.equal(summarizeDebtors(list).totalCount, 1);
});

test("findInvoiceModalTarget reads a row modalInitiator and the matching CMS modal", () => {
  const pageHtml = `
    <div class="modal" id="_CMSFinancesReceivablesViewAccount" data-view="\\_CMS\\Finances\\Receivables" data-display="ViewAccount"></div>
    <script>NanoModal.registerModal('_CMSFinancesReceivablesViewAccount', {}, {}, { ItemId: 'data-itemId', ManagerId: 'data-managerId' });</script>
  `;
  const rowHtml = `<tr class="light_row modalInitiator" data-item="801" data-for="_CMSFinancesReceivablesViewAccount" data-itemId="801" data-managerId="AccountsData"><td>801</td></tr>`;
  assert.deepEqual(findInvoiceModalTarget(pageHtml, rowHtml, "801"), {
    view: "\\_CMS\\Finances\\Receivables",
    display: "ViewAccount",
    modalId: "_CMSFinancesReceivablesViewAccount",
    fields: { ItemId: "801", ManagerId: "AccountsData" },
  });
});

test("findInvoiceModalTarget returns null when the row has no modal initiator", () => {
  assert.equal(
    findInvoiceModalTarget("<div></div>", `<tr data-item="801"><td>801</td></tr>`, "801"),
    null,
  );
});

test("findInvoiceModalTarget rejects write-like modal displays", () => {
  const pageHtml = `<div id="PayAccount" data-view="\\_CMS\\Finances\\Receivables" data-display="savePayment"></div>`;
  const rowHtml = `<tr class="modalInitiator" data-for="PayAccount" data-item="801"></tr>`;
  assert.equal(findInvoiceModalTarget(pageHtml, rowHtml, "801"), null);
});

test("parseInvoiceModalHtml reads labels, line items, notes and a PDF link", () => {
  const html = `
    <label>טלפון</label><input value="050-0000000" />
    <table>
      <tr><th>פריט</th><th>כמות</th><th>מחיר</th><th>סכום</th></tr>
      <tr><td>טיול ג'יפים</td><td>2</td><td>400</td><td>800</td></tr>
    </table>
    <label>הערות</label><textarea>לאסוף בלובי</textarea>
    <a href="/files/invoice-801.pdf">הורדת PDF</a>
  `;
  const parsed = parseInvoiceModalHtml(html);
  assert.equal(parsed.extraFields.some(field => field.label === "טלפון" && field.value === "050-0000000"), true);
  assert.deepEqual(parsed.lineItems, [
    { description: "טיול ג'יפים", quantity: "2", unitPrice: "400", amount: "800" },
  ]);
  assert.equal(parsed.notes, "לאסוף בלובי");
  assert.equal(parsed.documentHref, "/files/invoice-801.pdf");
});

test("mergeModalDetails prefers modal line items and keeps row amounts", () => {
  const parsedRow = parseDebtorDetailsRowsHtml(
    `<table>${header}${row({
      id: "801",
      created: "19.12.2026",
      name: "דנה לוי",
      items: "פריט כללי",
      balance: "4500.00",
    })}</table>`,
  )[0];
  const merged = mergeModalDetails(
    detailsFromRow(parsedRow),
    `<table><tr><th>פריט</th><th>סכום</th></tr><tr><td>טיול ג'יפים</td><td>800</td></tr></table>`,
  );
  assert.equal(merged.source, "receivables-row+modal");
  assert.equal(merged.amountToPay, 4500);
  assert.equal(merged.lineItems[0]?.description, "טיול ג'יפים");
});
