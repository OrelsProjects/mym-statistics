import assert from "node:assert/strict";
import test from "node:test";
import {
  detectAttachmentKind,
  isAllowedBlobUrl,
  validateAttachmentBytes,
  validateAttachmentQuota,
} from "./validate";
import { MAX_ATTACHMENT_BYTES } from "./types";

const pdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]);
const jpegBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const webpBytes = new Uint8Array([
  0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
]);

test("detects PDF and image magic bytes", () => {
  assert.deepEqual(detectAttachmentKind(pdfBytes), { kind: "pdf", mime: "application/pdf" });
  assert.deepEqual(detectAttachmentKind(jpegBytes), { kind: "image", mime: "image/jpeg" });
  assert.deepEqual(detectAttachmentKind(pngBytes), { kind: "image", mime: "image/png" });
  assert.deepEqual(detectAttachmentKind(webpBytes), { kind: "image", mime: "image/webp" });
  assert.equal(detectAttachmentKind(new Uint8Array([0x00, 0x01, 0x02])), null);
});

test("accepts a real PDF and rejects a renamed text file", () => {
  const ok = validateAttachmentBytes({
    bytes: pdfBytes,
    declaredMime: "application/pdf",
    declaredName: "תנאים.pdf",
    expectedKind: "pdf",
  });
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.kind, "pdf");
    assert.equal(ok.name, "תנאים.pdf");
  }

  const fake = validateAttachmentBytes({
    bytes: new Uint8Array([0x48, 0x65, 0x6c, 0x6c, 0x6f]),
    declaredMime: "application/pdf",
    declaredName: "notes.pdf",
    expectedKind: "pdf",
  });
  assert.equal(fake.ok, false);
});

test("rejects oversized files and wrong expected kind", () => {
  const big = validateAttachmentBytes({
    bytes: pdfBytes,
    size: MAX_ATTACHMENT_BYTES + 1,
    declaredName: "big.pdf",
  });
  assert.equal(big.ok, false);
  if (!big.ok) assert.match(big.error, /10MB/);

  const imageAsPdf = validateAttachmentBytes({
    bytes: jpegBytes,
    declaredMime: "image/jpeg",
    expectedKind: "pdf",
  });
  assert.equal(imageAsPdf.ok, false);
});

test("image quota allows up to 10 images", () => {
  assert.equal(validateAttachmentQuota({ kind: "image", existingPdfCount: 1, existingImageCount: 9 }).ok, true);
  assert.equal(validateAttachmentQuota({ kind: "image", existingPdfCount: 0, existingImageCount: 10 }).ok, false);
  assert.equal(
    validateAttachmentQuota({ kind: "image", existingPdfCount: 0, existingImageCount: 8, incomingCount: 3 }).ok,
    false,
  );
});

test("blob URLs must be https Vercel Blob hosts", () => {
  assert.equal(isAllowedBlobUrl("https://abc.public.blob.vercel-storage.com/messages/x.pdf"), true);
  assert.equal(isAllowedBlobUrl("https://evil.example/x.pdf"), false);
  assert.equal(isAllowedBlobUrl("http://abc.public.blob.vercel-storage.com/x.pdf"), false);
});
