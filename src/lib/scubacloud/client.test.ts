import assert from "node:assert/strict";
import test from "node:test";
import {
  isScubacloudConfigured,
  missingScubacloudConfig,
  parseScubacloudDashboard,
} from "./client";

const ENV_KEYS = [
  "SCUBACLOUD_API_BASE_URL",
  "SCUBACLOUD_API_TOKEN",
  "SCUBACLOUD_USERNAME",
  "SCUBACLOUD_PASSWORD",
] as const;

function withEnv(values: Partial<Record<(typeof ENV_KEYS)[number], string | undefined>>, run: () => void) {
  const previous: Record<string, string | undefined> = {};
  for (const key of ENV_KEYS) {
    previous[key] = process.env[key];
    if (values[key] === undefined) delete process.env[key];
    else process.env[key] = values[key];
  }
  try {
    run();
  } finally {
    for (const key of ENV_KEYS) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  }
}

test("is not configured when login and API env vars are missing", () => {
  withEnv({}, () => {
    assert.equal(isScubacloudConfigured(), false);
    assert.deepEqual(missingScubacloudConfig(), [
      "SCUBACLOUD_USERNAME",
      "SCUBACLOUD_PASSWORD",
    ]);
  });
});

test("is configured when SCUBACLOUD username and password are set", () => {
  withEnv(
    { SCUBACLOUD_USERNAME: "user@example.com", SCUBACLOUD_PASSWORD: "secret" },
    () => {
      assert.equal(isScubacloudConfigured(), true);
      assert.deepEqual(missingScubacloudConfig(), []);
    },
  );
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
