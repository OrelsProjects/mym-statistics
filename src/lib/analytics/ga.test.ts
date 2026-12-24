import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { afterEach, describe, it } from "node:test";
import { DEFAULT_GA_MEASUREMENT_ID, getGaMeasurementId } from "./ga";

const ENV_KEY = "NEXT_PUBLIC_GA_MEASUREMENT_ID";
const originalEnv = process.env[ENV_KEY];

afterEach(() => {
  if (originalEnv === undefined) delete process.env[ENV_KEY];
  else process.env[ENV_KEY] = originalEnv;
});

describe("GA4 measurement ID", () => {
  it("defaults to the public 054 Measurement ID when the env var is unset or blank", () => {
    delete process.env[ENV_KEY];
    assert.equal(DEFAULT_GA_MEASUREMENT_ID, "G-PDL1ESDFBQ");
    assert.equal(getGaMeasurementId(), "G-PDL1ESDFBQ");

    process.env[ENV_KEY] = "   ";
    assert.equal(getGaMeasurementId(), DEFAULT_GA_MEASUREMENT_ID);
  });

  it("trims a valid env override", () => {
    process.env[ENV_KEY] = "  G-TEST1234  ";
    assert.equal(getGaMeasurementId(), "G-TEST1234");
  });

  it("rejects an invalid env override instead of injecting it", () => {
    process.env[ENV_KEY] = "UA-123456-1";
    assert.equal(getGaMeasurementId(), null);

    process.env[ENV_KEY] = "G-BAD ID";
    assert.equal(getGaMeasurementId(), null);

    process.env[ENV_KEY] = "<script>alert(1)</script>";
    assert.equal(getGaMeasurementId(), null);
  });
});

describe("root layout GA4 tags", () => {
  it("loads gtag.js from the root layout and keeps existing analytics and Google verification", () => {
    const layout = readFileSync("src/app/layout.tsx", "utf8");
    assert.match(layout, /from ["']next\/script["']/);
    assert.match(layout, /getGaMeasurementId/);
    assert.match(layout, /googletagmanager\.com\/gtag\/js/);
    assert.match(layout, /strategy=["']afterInteractive["']/);
    assert.match(layout, /gtag\(['"]config['"]/);
    assert.equal(layout.includes("page_view"), false);
    assert.match(layout, /<Analytics\s*\/>/);
    assert.match(layout, /<SpeedInsights\s*\/>/);
    assert.match(layout, /google:\s*["']XkzpEy6NuyKmUrW9uSxx0v7DrdpG_uJ4XATJUXb6qxY["']/);
  });
});
