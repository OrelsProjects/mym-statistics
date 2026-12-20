import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import {
  clearCmsSessionForTests,
  fetchCmsPageHtml,
  postCmsFetchForm,
} from "./cmsClient";
import {
  clearDeepDesertDebtorCacheForTests,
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

const originalFetch = globalThis.fetch;
const originalEnv = {
  SCUBACLOUD_USERNAME: process.env.SCUBACLOUD_USERNAME,
  SCUBACLOUD_PASSWORD: process.env.SCUBACLOUD_PASSWORD,
  SCUBACLOUD_BASE_URL: process.env.SCUBACLOUD_BASE_URL,
  SCUBACLOUD_SITE: process.env.SCUBACLOUD_SITE,
};

type SessionState = { site: string; debtFilter: boolean };

let loginCount = 0;
let sessions = new Map<string, SessionState>();
let cookiesSeen = new Set<string>();
let selectNodeSites: string[] = [];
let stickSelectNode = true;
let receivablesDelayMs = 0;
let loadMoreSawSite: string[] = [];

function cookieFromInit(init?: RequestInit): string {
  const headers = init?.headers;
  if (!headers) return "";
  if (headers instanceof Headers) return headers.get("cookie") || headers.get("Cookie") || "";
  if (Array.isArray(headers)) {
    const found = headers.find(([name]) => name.toLowerCase() === "cookie");
    return found?.[1] || "";
  }
  const record = headers as Record<string, string>;
  return record.Cookie || record.cookie || "";
}

function sessionIdFromCookie(cookie: string): string {
  return cookie.match(/PHPSESSID=([^;]+)/)?.[1] || "";
}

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

function treeHtml(activeSite: string): string {
  const desertActive = activeSite === "deep_desert" ? " active_node" : "";
  const siamActive = activeSite === "deep_siam" ? " active_node" : "";
  return `<div id="AccountsDataTree" data-view="\\_CMS\\Finances\\Receivables" data-display="Home" data-custom="">
    <span class="node_selector${siamActive}" data-treeid="AccountsDataTree" data-site="deep_siam" data-id=""></span>
    <span class="node_selector${desertActive}" data-treeid="AccountsDataTree" data-site="deep_desert" data-id=""></span>
  </div>`;
}

function debtorRow(opts: { id: string; name: string; site: string; amount: string }): string {
  return `<tr class="light_row" data-item="${opts.id}" data-site="${opts.site}">
    <td>${opts.id}</td><td>20.12.2026</td><td>פריט</td><td>${opts.name}</td>
    <td>כן</td><td>חשבונית</td><td></td><td>20.12.2026</td>
    <td>${opts.amount}</td><td>0</td><td>0</td><td>0</td><td></td>
    <td>${opts.amount}</td>
  </tr>`;
}

function tableForSite(site: string): string {
  if (site === "deep_desert") {
    return `<table>${HEADER}${debtorRow({
      id: "501",
      name: "איגוד ההתעמלות בישראל",
      site: "deep_desert",
      amount: "19350.00",
    })}</table>`;
  }
  return `<table>${HEADER}${debtorRow({
    id: "901",
    name: "אנסולי קרמצקי",
    site: "deep_siam",
    amount: "450.00",
  })}</table>`;
}

function receivablesPage(state: SessionState): string {
  return `<html><body>
    ${treeHtml(state.site)}
    ${FILTERS}
    <div id="DSTotalRecords_AccountsDataDataSet"><span>1</span></div>
    ${tableForSite(state.site)}
  </body></html>`;
}

function refreshPayload(state: SessionState): Record<string, unknown> {
  return {
    Site: state.site,
    refreshElements: {
      AccountsDataTree: treeHtml(state.site),
      AccountsDataDataSetRefreshForm: tableForSite(state.site),
      DSTotalRecords_AccountsDataDataSet: `<div id="DSTotalRecords_AccountsDataDataSet"><span>1</span></div>`,
    },
  };
}

function sessionFor(cookie: string): SessionState {
  const id = sessionIdFromCookie(cookie);
  let state = sessions.get(id);
  if (!state) {
    state = { site: "deep_siam", debtFilter: false };
    sessions.set(id, state);
  }
  return state;
}

async function mockFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const url = String(input);
  const method = (init?.method || "GET").toUpperCase();
  const cookie = cookieFromInit(init);
  if (cookie) cookiesSeen.add(cookie);

  if (method === "GET" && /\/he\/CMS\/?$/.test(url.split("?")[0] || "")) {
    return htmlResponse(LOGIN_HTML, "PHPSESSID=loginpage; Path=/");
  }
  if (method === "GET" && url.includes("/he/CMS/") && !url.includes("/Finances/Receivables")) {
    return htmlResponse("<html><body>CMS dashboard</body></html>");
  }

  const body = typeof init?.body === "string" ? init.body : "";
  const form = new URLSearchParams(body);
  if (form.get("login") === "true") {
    loginCount += 1;
    const id = `session${loginCount}`;
    sessions.set(id, { site: "deep_siam", debtFilter: false });
    return jsonResponse({ userLoggedIn: true }, `PHPSESSID=${id}; Path=/`);
  }

  if (method === "GET" && url.includes("/Finances/Receivables")) {
    if (receivablesDelayMs > 0) {
      await new Promise(resolve => setTimeout(resolve, receivablesDelayMs));
    }
    return htmlResponse(receivablesPage(sessionFor(cookie)));
  }

  const action = form.get("Action") || "";
  if (action === "SelectNode") {
    const site = form.get("Site") || "";
    selectNodeSites.push(site);
    const state = sessionFor(cookie);
    if (stickSelectNode || site !== "deep_desert") {
      state.site = site || state.site;
    }
    const payload = refreshPayload(state);
    // Live CMS SelectNode replies are not guaranteed to echo Site; the tree
    // active_node marker is the session proof used when Site is absent.
    if (!stickSelectNode && site === "deep_desert") {
      delete payload.Site;
    }
    return jsonResponse(payload);
  }

  if (action === "ToggleCheck") {
    const state = sessionFor(cookie);
    state.debtFilter = form.get("Status") === "filter_checked";
    return jsonResponse(refreshPayload(state));
  }

  if (action === "LoadMore") {
    const state = sessionFor(cookie);
    loadMoreSawSite.push(state.site);
    return jsonResponse({ loadMore: { Body: "" } });
  }

  throw new Error(`unexpected CMS request ${method} ${url} ${body}`);
}

beforeEach(() => {
  process.env.SCUBACLOUD_USERNAME = "user@example.com";
  process.env.SCUBACLOUD_PASSWORD = "secret";
  process.env.SCUBACLOUD_BASE_URL = "https://deepsiam.club";
  process.env.SCUBACLOUD_SITE = "deep_siam";
  loginCount = 0;
  sessions = new Map();
  cookiesSeen = new Set();
  selectNodeSites = [];
  stickSelectNode = true;
  receivablesDelayMs = 0;
  loadMoreSawSite = [];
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

test("fetchDeepDesertDebtors uses an isolated PHP session and SelectNode deep_desert", async () => {
  await fetchCmsPageHtml("/he/CMS/Dashboard/Summary/");
  const defaultCookie = Array.from(cookiesSeen).find(cookie => /PHPSESSID=session/.test(cookie));
  assert.ok(defaultCookie);

  const data = await fetchDeepDesertDebtors();
  assert.equal(data.totalCount, 1);
  assert.equal(data.debtors[0].customerName, "איגוד ההתעמלות בישראל");
  assert.equal(data.debtors.some(row => row.customerName === "אנסולי קרמצקי"), false);
  assert.ok(selectNodeSites.includes("deep_desert"));
  assert.ok(loginCount >= 2, `expected a separate debtors login, saw ${loginCount}`);

  const sessionCookies = Array.from(cookiesSeen).filter(cookie => /PHPSESSID=session\d+/.test(cookie));
  assert.ok(
    sessionCookies.length >= 2,
    `expected isolated PHP sessions, saw ${sessionCookies.join(" | ")}`,
  );
});

test("concurrent Deep Siam SelectNode on the default jar cannot flip debtors to Deep Siam rows", async () => {
  receivablesDelayMs = 40;
  await fetchCmsPageHtml("/he/CMS/Dashboard/Summary/");

  const flip = (async () => {
    await new Promise(resolve => setTimeout(resolve, 10));
    await postCmsFetchForm(
      {
        Action: "SelectNode",
        View: "\\_CMS\\DivingSchool\\Reservations",
        Display: "Home",
        Site: "deep_siam",
        Node: "",
        ElementId: "DivingReservationDataTree",
        CustomVars: "",
      },
      "https://deepsiam.club/he/CMS/DivingSchool/Reservations/",
    );
  })();

  const [data] = await Promise.all([fetchDeepDesertDebtors(), flip]);
  assert.equal(data.debtors[0]?.customerName, "איגוד ההתעמלות בישראל");
  assert.equal(data.totalOpenBalance, 19350);
  assert.equal(
    data.debtors.some(row => row.customerName === "אנסולי קרמצקי"),
    false,
  );
  const desertSessions = Array.from(sessions.values()).filter(state => state.site === "deep_desert");
  const siamSessions = Array.from(sessions.values()).filter(state => state.site === "deep_siam");
  assert.ok(desertSessions.length >= 1);
  assert.ok(siamSessions.length >= 1);
});

test("fetchDeepDesertDebtors fails closed when SelectNode does not stick on deep_desert", async () => {
  stickSelectNode = false;
  await assert.rejects(() => fetchDeepDesertDebtors(), /not on deep_desert|did not stick|deep_siam/);
});

test("fetchDeepDesertDebtors rejects a SelectNode payload that stays on Deep Siam", async () => {
  const inner = mockFetch;
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const response = await inner(input, init);
    const body = typeof init?.body === "string" ? init.body : "";
    if (new URLSearchParams(body).get("Action") === "SelectNode") {
      const payload = (await response.json()) as Record<string, unknown>;
      payload.Site = "deep_siam";
      return jsonResponse(payload);
    }
    return response;
  }) as typeof fetch;
  await assert.rejects(() => fetchDeepDesertDebtors(), /deep_siam|not on deep_desert|did not stick/);
});

test("a rejected Deep Siam Receivables response is not cached", async () => {
  stickSelectNode = false;
  await assert.rejects(() => fetchDeepDesertDebtors(), /not on deep_desert|did not stick|deep_siam/);
  stickSelectNode = true;
  const data = await fetchDeepDesertDebtors();
  assert.equal(data.debtors[0]?.customerName, "איגוד ההתעמלות בישראל");
  assert.equal(data.totalCount, 1);
});
