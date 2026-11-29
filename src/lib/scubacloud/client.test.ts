import assert from "node:assert/strict";
import test from "node:test";
import {
  isScubacloudConfigured,
  missingScubacloudConfig,
  parseScubacloudDashboard,
} from "./client";

test("is not configured when API env vars are missing", () => {
  const previousUrl = process.env.SCUBACLOUD_API_BASE_URL;
  const previousToken = process.env.SCUBACLOUD_API_TOKEN;
  delete process.env.SCUBACLOUD_API_BASE_URL;
  delete process.env.SCUBACLOUD_API_TOKEN;
  try {
    assert.equal(isScubacloudConfigured(), false);
    assert.deepEqual(missingScubacloudConfig(), [
      "SCUBACLOUD_API_BASE_URL",
      "SCUBACLOUD_API_TOKEN",
    ]);
  } finally {
    if (previousUrl !== undefined) process.env.SCUBACLOUD_API_BASE_URL = previousUrl;
    else delete process.env.SCUBACLOUD_API_BASE_URL;
    if (previousToken !== undefined) process.env.SCUBACLOUD_API_TOKEN = previousToken;
    else delete process.env.SCUBACLOUD_API_TOKEN;
  }
});

test("parseScubacloudDashboard rejects incomplete payloads instead of filling fake numbers", () => {
  assert.equal(parseScubacloudDashboard(null), null);
  assert.equal(parseScubacloudDashboard({}), null);
  assert.equal(
    parseScubacloudDashboard({
      todayRevenue: { amount: 24680, updatedAt: "2026-11-29T14:50:00.000Z" },
    }),
    null,
  );
});

test("parseScubacloudDashboard accepts a complete live payload", () => {
  const parsed = parseScubacloudDashboard({
    todayRevenue: {
      amount: 100,
      updatedAt: "2026-11-29T14:50:00.000Z",
      terminals: [{ name: "דלפק", amount: 100 }],
    },
    period: {
      revenue: { amount: 200, previous: 180 },
      receipts: { amount: 190, previous: 170 },
      receivables: { amount: 10, previous: 0 },
      paymentMethods: [{ name: "אשראי", amount: 190 }],
      terminals: [{ name: "דלפק", amount: 200, previous: 180 }],
    },
    conversion: {
      calls: 10,
      orders: 2,
      orderValue: 50,
      tags: [{ name: "היכרות", calls: 10, orders: 2, successRate: 0.2, value: 50 }],
    },
  });
  assert.ok(parsed);
  assert.equal(parsed?.todayRevenue.amount, 100);
  assert.equal(parsed?.conversion.orders, 2);
});
