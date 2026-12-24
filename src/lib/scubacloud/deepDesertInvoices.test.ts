import assert from "node:assert/strict";
import test from "node:test";
import {
  amountToPay,
  assertDeepDesertReceivableRows,
  assertDeepDesertReceivablesSite,
  parseInvoiceDateKey,
  parseReceivablesTableHtml,
  receivablesActiveSite,
  receivablesColumnsFromHeader,
  receivablesTreeTarget,
  selectLastInvoices,
  tableHtmlFromRefresh,
} from "./deepDesertInvoices";

const header = `<tr class="ds-columns-row">
  <th>מספר חשבון</th><th>נוצר</th><th>פרטי חשבון</th><th>שם הלקוח</th>
  <th>הלקוח הגיע</th><th>חשבונית מס</th><th>סוכן</th><th>עדכון אחרון</th>
  <th>ברוטו</th><th>הנחות</th><th>מע"מ</th><th>שולם</th><th>הערות</th><th>יתרה</th>
</tr>`;

function row(opts: {
  id: string;
  created: string;
  items: string;
  name: string;
  gross: string;
  discounts?: string;
  balance?: string;
  invoice?: string;
}): string {
  return `<tr class="light_row" data-item="${opts.id}">
    <td>${opts.id}</td><td>${opts.created}</td><td>${opts.items}</td><td>${opts.name}</td>
    <td>כן</td><td>${opts.invoice || "חשבונית"}</td><td></td><td>${opts.created}</td>
    <td>${opts.gross}</td><td>${opts.discounts ?? "0"}</td><td>0</td><td>0</td><td></td>
    <td>${opts.balance ?? "100"}</td>
  </tr>`;
}

test("receivablesColumnsFromHeader maps the verified 14-column AccountsData table", () => {
  const columns = receivablesColumnsFromHeader(`<table>${header}</table>`);
  assert.ok(columns);
  assert.equal(columns?.id, 0);
  assert.equal(columns?.created, 1);
  assert.equal(columns?.items, 2);
  assert.equal(columns?.name, 3);
  assert.equal(columns?.invoice, 5);
  assert.equal(columns?.gross, 8);
  assert.equal(columns?.discounts, 9);
  assert.equal(columns?.balance, 13);
  assert.equal(columns?.arrived, 4);
  assert.equal(columns?.agent, 6);
  assert.equal(columns?.updated, 7);
  assert.equal(columns?.vat, 10);
  assert.equal(columns?.paid, 11);
  assert.equal(columns?.notes, 12);
});

test("parseReceivablesTableHtml maps name, items, and ברוטו minus הנחות", () => {
  const html = `<table>${header}${row({
    id: "501",
    created: "19.12.2026",
    items: "טלפון לוויני, חובש",
    name: "נועה כהן",
    gross: "1,480",
    discounts: "80",
  })}</table>`;
  const rows = parseReceivablesTableHtml(html);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].customerName, "נועה כהן");
  assert.equal(rows[0].items, "טלפון לוויני, חובש");
  assert.equal(rows[0].amountToPay, 1400);
  assert.equal(rows[0].date, "19.12.2026");
});

test("amountToPay uses ברוטו when הנחות is empty or zero", () => {
  assert.equal(amountToPay(1250, 0), 1250);
  assert.equal(amountToPay(1250, null), 1250);
  assert.equal(amountToPay(1250, 50), 1200);
});

test("selectLastInvoices drops cancelled rows, sorts newest first, and keeps 10", () => {
  const rows = parseReceivablesTableHtml(
    `<table>${header}${Array.from({ length: 12 }, (_, i) =>
      row({
        id: String(100 + i),
        created: `${String(i + 1).padStart(2, "0")}.12.2026`,
        items: "פריט",
        name: `לקוח ${i + 1}`,
        gross: String(100 + i),
      }),
    ).join("")}${row({
      id: "999",
      created: "20.12.2026",
      items: "מבוטל",
      name: "לקוח מבוטל",
      gross: "50",
      balance: "מבוטל",
    })}</table>`,
  );
  const last = selectLastInvoices(rows, 10);
  assert.equal(last.length, 10);
  assert.equal(last[0].id, "111");
  assert.equal(last[0].customerName, "לקוח 12");
  assert.equal(last[9].id, "102");
  assert.equal(last.some(item => item.customerName === "לקוח מבוטל"), false);
});

test("parseInvoiceDateKey understands CMS day-first dates", () => {
  assert.ok(parseInvoiceDateKey("20.12.2026") > parseInvoiceDateKey("19.12.2026"));
});

test("receivablesTreeTarget reads the deep_desert SelectNode fields from the sidebar", () => {
  const html = `
    <div id="AccountsDataTree" data-view="\\_CMS\\Finances\\Receivables" data-display="Home" data-custom="">
      <span class="node_selector" data-treeid="AccountsDataTree" data-site="deep_siam" data-id=""></span>
      <span class="node_selector" data-treeid="AccountsDataTree" data-site="deep_desert" data-id=""></span>
      <span class="node_selector" data-treeid="AccountsDataTree" data-site="deep_desert" data-id="2026"></span>
    </div>`;
  assert.deepEqual(receivablesTreeTarget(html), {
    view: "\\_CMS\\Finances\\Receivables",
    display: "Home",
    elementId: "AccountsDataTree",
    customVars: "",
    site: "deep_desert",
    node: "",
  });
});

test("receivablesActiveSite reads the CMS active_node marker", () => {
  const html = `
    <div id="AccountsDataTree">
      <span class="node_selector active_node" data-treeid="AccountsDataTree" data-site="deep_desert" data-id=""></span>
      <span class="node_selector" data-treeid="AccountsDataTree" data-site="deep_siam" data-id=""></span>
    </div>`;
  assert.equal(receivablesActiveSite(html), "deep_desert");
  assert.doesNotThrow(() => assertDeepDesertReceivablesSite(html));
});

test("assertDeepDesertReceivablesSite rejects Deep Siam active nodes", () => {
  const siam = `
    <span class="node_selector active_node" data-site="deep_siam" data-id=""></span>
    <span class="node_selector" data-site="deep_desert" data-id=""></span>`;
  assert.equal(receivablesActiveSite(siam), "deep_siam");
  assert.throws(() => assertDeepDesertReceivablesSite(siam), /not on deep_desert/);
  assert.doesNotThrow(() =>
    assertDeepDesertReceivablesSite(
      `<span class="node_selector" data-site="deep_desert" data-id=""></span>`,
    ),
  );
});

test("assertDeepDesertReceivableRows rejects rows tagged with another site", () => {
  assert.doesNotThrow(() =>
    assertDeepDesertReceivableRows(`<tr class="light_row" data-item="1" data-site="deep_desert"><td>x</td></tr>`),
  );
  assert.throws(
    () =>
      assertDeepDesertReceivableRows(
        `<tr class="light_row" data-item="2" data-site="deep_siam"><td>x</td></tr>`,
      ),
    /non-Deep-Desert/,
  );
});

test("tableHtmlFromRefresh prefers the AccountsData dataset fragment", () => {
  const html = tableHtmlFromRefresh({
    refreshElements: {
      AccountsDataDataSetRefreshForm: `<table>${header}</table>`,
      other: "<div>ignore</div>",
    },
  });
  assert.match(html, /שם הלקוח/);
});
