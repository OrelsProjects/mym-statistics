import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { clearCmsSessionForTests } from "./cmsClient";
import {
  clearDeepDesertDebtorCacheForTests,
  fetchDeepDesertDebtorDetails,
  fetchDeepDesertDebtors,
} from "./debtors";

const LOGIN_HTML = `<form id="StaticLoginForm"><input name="username" type="text" value="" /><input name="password" type="password" value="" /></form>`;

const HEADER = `<tr class="ds-columns-row">
  <th>מספר חשבון</th><th>נוצר</th><th>פרטי חשבון</th><th>שם הלקוח</th>
  <th>הלקוח הגיע</th><th>חשבונית מס</th><th>סוכן</th><th>עדכון אחרון</th>
  <th>ברוטו</th><th>הנחות</th><th>מע"מ</th><th>שולם</th><th>הערות</th><th>יתרה</th>
</tr>`;

const FILTERS = `<div id="AccountsDataFilters" data-view="\\_CMS\\Finances\\Receivables" data-display="Home" data-custom="">
  <span class="filtersCheckbox filter_unchecked" id="AccountsDataFiltersPaymentStatus317c313530303030"
    data-filtersId="AccountsDataFilters" data-name="PaymentStatus" data-id="1|150000">חוב</span>
</div>`;

const MODAL = `<div class="modal" id="_CMSFinancesReceivablesViewAccount" data-view="\\_CMS\\Finances\\Receivables" data-display="ViewAccount"></div>`;

const originalFetch = globalThis.fetch;
const originalEnv = {
  SCUBACLOUD_USERNAME: process.env.SCUBACLOUD_USERNAME,
  SCUBACLOUD_PASSWORD: process.env.SCUBACLOUD_PASSWORD,
  SCUBACLOUD_BASE_URL: process.env.SCUBACLOUD_BASE_URL,
  SCUBACLOUD_SITE: process.env.SCUBACLOUD_SITE,
};

let modalLaunches: Array<Record<string, string>> = [];
let forbiddenActions: string[] = [];

function jsonResponse(body: unknown, cookies?: string): Response {
  const headers = new Headers({ "content-type": "application/json" });
  if (cookies) headers.append("set-cookie", cookies);
  return new Response(JSON.stringify(body), { status: 200, headers });
}

function htmlResponse(html: string, cookies?: string): Response {
  const headers = new Headers({ "content-type": "text/html" });
  if (cookies) headers.append("set-cookie", cookies);
  return new Response(html, { status: 200, headers });
}

function treeHtml(): string {
  return `<div id="AccountsDataTree" data-view="\\_CMS\\Finances\\Receivables" data-display="Home" data-custom="">
    <span class="node_selector" data-treeid="AccountsDataTree" data-site="deep_siam" data-id=""></span>
    <span class="node_selector active_node" data-treeid="AccountsDataTree" data-site="deep_desert" data-id=""></span>
  </div>`;
}

function debtorRow(): string {
  return `<tr class="light_row modalInitiator" data-item="501" data-site="deep_desert" data-for="_CMSFinancesReceivablesViewAccount" data-itemId="501" data-managerId="AccountsData">
    <td>501</td><td>20.12.2026</td><td>סיור מדברי</td><td>איגוד ההתעמלות בישראל</td>
    <td>כן</td><td>חשבונית 88</td><td>איציק</td><td>21.12.2026</td>
    <td>19350.00</td><td>0</td><td>0</td><td>0</td><td>לתשלום</td>
    <td>19350.00</td>
  </tr>`;
}

function tableHtml(): string {
  return `<table>${HEADER}${debtorRow()}</table>`;
}

function receivablesPage(): string {
  return `<html><body>
    ${treeHtml()}
    ${FILTERS}
    ${MODAL}
    <div id="DSTotalRecords_AccountsDataDataSet"><span>1</span></div>
    ${tableHtml()}
  </body></html>`;
}

function refreshPayload(): Record<string, unknown> {
  return {
    Site: "deep_desert",
    refreshElements: {
      AccountsDataTree: treeHtml(),
      AccountsDataDataSetRefreshForm: tableHtml(),
      DSTotalRecords_AccountsDataDataSet: `<div id="DSTotalRecords_AccountsDataDataSet"><span>1</span></div>`,
    },
  };
}

async function mockFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const url = String(input);
  const method = (init?.method || "GET").toUpperCase();
  if (method === "GET" && /\/he\/CMS\/?$/.test(url.split("?")[0] || "")) {
    return htmlResponse(LOGIN_HTML, "PHPSESSID=loginpage; Path=/");
  }
  const body = typeof init?.body === "string" ? init.body : "";
  const form = new URLSearchParams(body);
  if (form.get("login") === "true") {
    return jsonResponse({ userLoggedIn: true }, "PHPSESSID=session1; Path=/");
  }
  if (method === "GET" && url.includes("/Finances/Receivables")) {
    return htmlResponse(receivablesPage());
  }
  const action = form.get("Action") || "";
  if (/^(save|set|use|create|delete|remove|modify|update|edit|add|pay)/i.test(action)) {
    forbiddenActions.push(action);
    throw new Error(`forbidden ${action}`);
  }
  if (action === "SelectNode" || action === "ToggleCheck") {
    return jsonResponse(refreshPayload());
  }
  if (action === "LoadMore") {
    return jsonResponse({ loadMore: { Body: "" } });
  }
  if (form.get("__initialLaunch__") === "_CMSFinancesReceivablesViewAccount") {
    modalLaunches.push(Object.fromEntries(form.entries()));
    return jsonResponse({
      HTML: `<h2>פרטי חשבון</h2><label>טלפון</label><span>08-0000000</span>
        <table><tr><th>פריט</th><th>סכום</th></tr><tr><td>סיור מדברי</td><td>19350</td></tr></table>`,
      request_identifier: form.get("request_identifier"),
    });
  }
  throw new Error(`unexpected CMS request ${method} ${url} ${body}`);
}

beforeEach(() => {
  process.env.SCUBACLOUD_USERNAME = "user@example.com";
  process.env.SCUBACLOUD_PASSWORD = "secret";
  process.env.SCUBACLOUD_BASE_URL = "https://deepsiam.club";
  process.env.SCUBACLOUD_SITE = "deep_siam";
  modalLaunches = [];
  forbiddenActions = [];
  clearCmsSessionForTests();
  clearDeepDesertDebtorCacheForTests();
  globalThis.fetch = mockFetch as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  clearCmsSessionForTests();
  clearDeepDesertDebtorCacheForTests();
  for (const [key, value] of Object.entries(originalEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

test("fetchDeepDesertDebtorDetails reads the row and a read-only invoice modal", async () => {
  const list = await fetchDeepDesertDebtors();
  assert.equal(list.totalCount, 1);
  assert.equal(list.totalOpenBalance, 19350);

  const details = await fetchDeepDesertDebtorDetails("501");
  assert.ok(details);
  assert.equal(details?.customerName, "איגוד ההתעמלות בישראל");
  assert.equal(details?.items, "סיור מדברי");
  assert.equal(details?.invoiceNumber, "חשבונית 88");
  assert.equal(details?.notes, "לתשלום");
  assert.equal(details?.agent, "איציק");
  assert.equal(details?.source, "receivables-row+modal");
  assert.equal(details?.lineItems[0]?.description, "סיור מדברי");
  assert.equal(modalLaunches.length, 1);
  assert.equal(modalLaunches[0].Display, "ViewAccount");
  assert.equal(modalLaunches[0].ItemId, "501");
  assert.equal(modalLaunches[0].Action, undefined);
  assert.deepEqual(forbiddenActions, []);
});

test("fetchDeepDesertDebtorDetails hides excluded names and unknown ids", async () => {
  await fetchDeepDesertDebtors();
  assert.equal(await fetchDeepDesertDebtorDetails("999"), null);
  assert.equal(await fetchDeepDesertDebtorDetails("../etc"), null);
});
