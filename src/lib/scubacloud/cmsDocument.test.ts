import assert from "node:assert/strict";
import test from "node:test";
import { cmsSameOriginPath } from "./cmsClient";

test("cmsSameOriginPath keeps CMS paths and rejects other hosts", () => {
  process.env.SCUBACLOUD_BASE_URL = "https://deepsiam.club";
  assert.equal(cmsSameOriginPath("/he/CMS/Finances/Invoice/1.pdf"), "/he/CMS/Finances/Invoice/1.pdf");
  assert.equal(
    cmsSameOriginPath("https://deepsiam.club/files/invoice.pdf"),
    "/files/invoice.pdf",
  );
  assert.equal(cmsSameOriginPath("https://evil.example/invoice.pdf"), null);
  assert.equal(cmsSameOriginPath("javascript:alert(1)"), null);
});
