import assert from "node:assert/strict";
import test from "node:test";
import type { MessageAttachmentPublic } from "@/lib/messageAttachments/types";
import {
  attachmentShareSummary,
  forwardMessageText,
  forwardMessageWithAttachments,
  whatsappShareUrl,
  whatsappTextWithAttachments,
} from "./messageShare";

const pdf: MessageAttachmentPublic = {
  id: "pdf-1",
  kind: "pdf",
  url: "/api/message-files/pdf-1",
  name: "terms.pdf",
  size: 1200,
  mime: "application/pdf",
  sortOrder: 0,
};

const images: MessageAttachmentPublic[] = [1, 2, 3].map(n => ({
  id: `img-${n}`,
  kind: "image" as const,
  url: `/api/message-files/img-${n}`,
  name: `photo-${n}.jpg`,
  size: 800,
  mime: "image/jpeg",
  sortOrder: n,
}));

test("whatsapp share URL has no recipient and encodes the text", () => {
  const url = whatsappShareUrl("שלום איציק\nשורה 2");
  assert.equal(url.startsWith("https://wa.me/?text="), true);
  assert.equal(url.includes("972"), false);
  assert.equal(url.includes("phone"), false);
  assert.equal(decodeURIComponent(url.slice("https://wa.me/?text=".length)), "שלום איציק\nשורה 2");
});

test("empty text still produces a picker URL", () => {
  assert.equal(whatsappShareUrl(""), "https://wa.me/?text=");
});

test("fallback links default to the 054 site file route", () => {
  const text = whatsappTextWithAttachments("שלום", [pdf]);
  assert.equal(
    text,
    "שלום\n\nהקובץ המצורף: https://www.0542444505.com/api/message-files/pdf-1",
  );
});

test("fallback text for a PDF uses the attached-file line", () => {
  const text = whatsappTextWithAttachments("שלום", [pdf], "https://www.0542444505.com");
  assert.equal(
    text,
    "שלום\n\nהקובץ המצורף: https://www.0542444505.com/api/message-files/pdf-1",
  );
});

test("fallback text lists every PDF and image download link", () => {
  const text = whatsappTextWithAttachments("גוף", [pdf, ...images], "https://example.com");
  assert.match(text, /^גוף\n\nקבצים מצורפים:\n/);
  assert.match(text, /terms\.pdf: https:\/\/example.com\/api\/message-files\/pdf-1/);
  assert.match(text, /photo-3\.jpg: https:\/\/example.com\/api\/message-files\/img-3/);
});

test("share summary lists text, PDF and image count", () => {
  assert.equal(attachmentShareSummary([]), "טקסט");
  assert.equal(attachmentShareSummary([pdf]), "טקסט + PDF");
  assert.equal(attachmentShareSummary([pdf, ...images]), "טקסט + PDF + 3 תמונות");
});

type ShareCall = { text?: string; files?: File[]; title?: string };

function installBrowser(opts: {
  canShare?: boolean | ((data: ShareData) => boolean);
  shareImpl?: (data: ShareData) => Promise<void>;
  fetchOk?: boolean;
}) {
  const shares: ShareCall[] = [];
  const opened: string[] = [];
  const nav = {
    share: async (data: ShareData) => {
      shares.push({
        text: data.text,
        files: data.files,
        title: data.title,
      });
      if (opts.shareImpl) await opts.shareImpl(data);
    },
    canShare: (data: ShareData) => {
      if (typeof opts.canShare === "function") return opts.canShare(data);
      return Boolean(opts.canShare);
    },
  };
  Object.defineProperty(globalThis, "navigator", { value: nav, configurable: true, writable: true });
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    writable: true,
    value: {
      location: { origin: "https://www.0542444505.com" },
      open: (url: string) => {
        opened.push(url);
      },
    },
  });
  (globalThis as any).fetch = async () => {
    if (opts.fetchOk === false) return { ok: false };
    return {
      ok: true,
      blob: async () => new Blob(["file-bytes"], { type: "application/pdf" }),
    };
  };
  return { shares, opened };
}

test("text-only share still uses navigator.share without files", async () => {
  const env = installBrowser({ canShare: true });
  const result = await forwardMessageText("hello", "title");
  assert.equal(result, "shared");
  assert.equal(env.shares.length, 1);
  assert.equal(env.shares[0].text, "hello");
  assert.equal(env.shares[0].files, undefined);
  assert.equal(env.opened.length, 0);
});

test("messages without attachments keep the text-only WhatsApp fallback", async () => {
  const env = installBrowser({ canShare: false });
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    writable: true,
    value: { ...((globalThis as any).navigator), share: undefined },
  });
  const result = await forwardMessageWithAttachments({ text: "רק טקסט", attachments: [] });
  assert.equal(result, "whatsapp");
  assert.equal(env.opened.length, 1);
  assert.equal(
    decodeURIComponent(env.opened[0].slice("https://wa.me/?text=".length)),
    "רק טקסט",
  );
});

test("canShare true shares text together with PDF and images", async () => {
  const env = installBrowser({ canShare: true });
  const result = await forwardMessageWithAttachments({
    text: "עם קבצים",
    title: "כותרת",
    attachments: [pdf, ...images],
  });
  assert.equal(result, "shared");
  assert.equal(env.shares.length, 1);
  assert.equal(env.shares[0].text, "עם קבצים");
  assert.equal(env.shares[0].files?.length, 4);
  assert.equal(env.shares[0].files?.[0].name, "terms.pdf");
  assert.equal(env.opened.length, 0);
});

test("canShare false falls back to wa.me with download links for every file", async () => {
  const env = installBrowser({ canShare: false });
  const result = await forwardMessageWithAttachments({
    text: "עם קבצים",
    attachments: [pdf, ...images],
  });
  assert.equal(result, "whatsapp");
  assert.equal(env.shares.length, 0);
  const decoded = decodeURIComponent(env.opened[0].slice("https://wa.me/?text=".length));
  assert.match(decoded, /terms\.pdf: https:\/\/www\.0542444505\.com\/api\/message-files\/pdf-1/);
  assert.match(decoded, /photo-1\.jpg: https:\/\/www\.0542444505\.com\/api\/message-files\/img-1/);
});

test("mixed canShare failure does not share a partial file set", async () => {
  const env = installBrowser({
    canShare: data => !(data.files && data.files.length > 1),
  });
  const result = await forwardMessageWithAttachments({
    text: "מעורב",
    attachments: [pdf, ...images],
  });
  assert.equal(result, "whatsapp");
  assert.equal(env.shares.length, 0);
  assert.equal(env.opened.length, 1);
});
