import assert from "node:assert/strict";
import test from "node:test";
import {
  formatDebtorInvoiceDate,
  parseDebtorRowsHtml,
  parseOpenBalance,
  selectOpenDebtors,
  summarizeDebtors,
} from "./debtors";
import { receivablesDebtFilterTarget } from "./deepDesertInvoices";

const header = `<tr class="ds-columns-row">
  <th>מספר חשבון</th><th>נוצר</th><th>פרטי חשבון</th><th>שם הלקוח</th>
  <th>הלקוח הגיע</th><th>חשבונית מס</th><th>סוכן</th><th>עדכון אחרון</th>
  <th>ברוטו</th><th>הנחות</th><th>מע"מ</th><th>שולם</th><th>הערות</th><th>יתרה</th>
</tr>`;

function row(opts: {
  id: string;
  created: string;
  name: string;
  gross: string;
  paid?: string;
  balance: string;
  invoice?: string;
}): string {
  return `<tr class="light_row" data-item="${opts.id}">
    <td>${opts.id}</td><td>${opts.created}</td><td>פריט</td><td>${opts.name}</td>
    <td>כן</td><td>${opts.invoice || "חשבונית"}</td><td></td><td>${opts.created}</td>
    <td>${opts.gross}</td><td>0</td><td>0</td><td>${opts.paid ?? "0"}</td><td></td>
    <td>${opts.balance}</td>
  </tr>`;
}

test("parseOpenBalance keeps יתרה > 0 and drops שולם, מבוטל and zero", () => {
  assert.equal(parseOpenBalance("19350.00"), 19350);
  assert.equal(parseOpenBalance("3,006.00"), 3006);
  assert.equal(parseOpenBalance("4500.00"), 4500);
  assert.equal(parseOpenBalance("שולם"), null);
  assert.equal(parseOpenBalance("מבוטל"), null);
  assert.equal(parseOpenBalance("0.00"), null);
  assert.equal(parseOpenBalance("0"), null);
});

test("parseDebtorRowsHtml uses remaining יתרה for partly paid accounts, not gross", () => {
  const html = `<table>${header}${row({
    id: "801",
    created: "19.12.2026 14:20",
    name: "דנה לוי",
    gross: "10,000",
    paid: "5,500",
    balance: "4500.00",
  })}${row({
    id: "802",
    created: "18.12.2026",
    name: "שולם כהן",
    gross: "1200",
    paid: "1200",
    balance: "שולם",
  })}${row({
    id: "803",
    created: "17.12.2026",
    name: "מבוטל ישראלי",
    gross: "800",
    balance: "מבוטל",
  })}</table>`;
  const rows = parseDebtorRowsHtml(html);
  assert.equal(rows.length, 3);
  assert.equal(rows[0].customerName, "דנה לוי");
  assert.equal(rows[0].amountToPay, 4500);
  assert.equal(rows[0].invoiceDate, "19.12.2026");
  assert.equal(rows[1].paid, true);
  assert.equal(rows[2].cancelled, true);

  const open = selectOpenDebtors(rows);
  assert.equal(open.length, 1);
  assert.equal(open[0].customerName, "דנה לוי");
  assert.equal(open[0].amountToPay, 4500);
  assert.deepEqual(summarizeDebtors(open), {
    debtors: open,
    totalCount: 1,
    totalOpenBalance: 4500,
  });
});

test("selectOpenDebtors sorts newest invoice first", () => {
  const rows = parseDebtorRowsHtml(
    `<table>${header}${row({
      id: "1",
      created: "01.12.2026",
      name: "ישן",
      gross: "100",
      balance: "100.00",
    })}${row({
      id: "2",
      created: "20.12.2026",
      name: "חדש",
      gross: "200",
      balance: "200.00",
    })}</table>`,
  );
  const open = selectOpenDebtors(rows);
  assert.equal(open[0].customerName, "חדש");
  assert.equal(open[1].customerName, "ישן");
});

test("parseDebtorRowsHtml reads LoadMore rows that omit the header", () => {
  const html = `<table>${row({
    id: "901",
    created: "20.12.2026",
    name: "נועה כהן",
    gross: "3006",
    balance: "3006.00",
  })}</table>`;
  const open = selectOpenDebtors(parseDebtorRowsHtml(html));
  assert.equal(open.length, 1);
  assert.equal(open[0].customerName, "נועה כהן");
  assert.equal(open[0].amountToPay, 3006);
});

test("selectOpenDebtors hides the permanently ignored Deep Desert names and keeps totals aligned", () => {
  const html = `<table>${header}${row({
    id: "701",
    created: "20.12.2026",
    name: "דנה לוי",
    gross: "1000",
    balance: "1000.00",
  })}${row({
    id: "702",
    created: "19.12.2026",
    name: "סיונוב ליאור שי",
    gross: "2500",
    balance: "2500.00",
  })}${row({
    id: "703",
    created: "18.12.2026",
    name: "בשביל תמר טיולים ונופש בע״מ",
    gross: "800",
    balance: "800.00",
  })}${row({
    id: "705",
    created: "18.12.2026",
    name: 'בשביל תמר טיולים נופש בע"מ',
    gross: "900",
    balance: "900.00",
  })}${row({
    id: "706",
    created: "18.12.2026",
    name: "תמר כהן",
    gross: "150",
    balance: "150.00",
  })}${row({
    id: "704",
    created: "17.12.2026",
    name: "נועה כהן",
    gross: "400",
    balance: "400.00",
  })}</table>`;
  const open = selectOpenDebtors(parseDebtorRowsHtml(html));
  assert.deepEqual(
    open.map(debtor => debtor.customerName),
    ["דנה לוי", "תמר כהן", "נועה כהן"],
  );
  assert.deepEqual(summarizeDebtors(open), {
    debtors: open,
    totalCount: 3,
    totalOpenBalance: 1550,
  });
});

test("formatDebtorInvoiceDate keeps a clean day-first date", () => {
  assert.equal(formatDebtorInvoiceDate("20.12.2026 09:15"), "20.12.2026");
  assert.equal(formatDebtorInvoiceDate(""), "—");
});

test("receivablesDebtFilterTarget reads the חוב checkbox without saving filters", () => {
  const html = `
    <div id="AccountsDataFilters" data-view="\\_CMS\\Finances\\Receivables" data-display="Home" data-custom="">
      <span class="filtersCheckbox filter_unchecked" id="AccountsDataFiltersPaymentStatus317c313530303030"
        data-filtersId="AccountsDataFilters" data-name="PaymentStatus" data-id="1|150000">חוב</span>
    </div>`;
  assert.deepEqual(receivablesDebtFilterTarget(html), {
    view: "\\_CMS\\Finances\\Receivables",
    display: "Home",
    name: "PaymentStatus",
    checkboxId: "1|150000",
    elementId: "AccountsDataFilters",
    customVars: "",
    checked: false,
  });
});
