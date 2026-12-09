import assert from "node:assert/strict";
import test from "node:test";
import { customerEmail, gmailComposeUrl, GOLD_GIFT_LINE, mailtoUrl, mailSubject, quoteText, whatsappTargets, type QuoteDraft } from "./quoteExport";

const q: QuoteDraft = {
  v: 1,
  number: "261209-1147",
  createdAt: "2026-12-09T09:47:00.000Z",
  title: "הצעת מחיר",
  client: { name: "עירית", phone: "054-1234567", email: "iritmaoz@ortaltour.co.il" },
  agent: { name: "דיפ סיאם", phone: "054-2444505", email: "" },
  dates: "",
  notes: "",
  lines: [{ key: "a", itemId: null, name: "טיול", note: "", qty: 1, price: 700 }],
};

test("whatsapp targets the customer phone in 972 form and WhatsApp Business on Android", () => {
  const t = whatsappTargets(q);
  assert.equal(t.phone, "972541234567");
  assert.ok(t.app.startsWith("whatsapp://send?phone=972541234567&text="));
  assert.ok(t.web.startsWith("https://web.whatsapp.com/send?phone=972541234567&text="));
  assert.ok(t.intent.startsWith("intent://send?phone=972541234567&text="));
  assert.ok(t.intent.includes("package=com.whatsapp.w4b"));
  assert.ok(t.intent.includes("scheme=whatsapp"));
  assert.ok(t.intent.endsWith(";end"));
  assert.ok(decodeURIComponent(t.intent.split("S.browser_fallback_url=")[1].replace(/;end$/, "")).startsWith("https://wa.me/972541234567?text="));
});

test("the gold 1+2 package carries the free-dive line in quote text", () => {
  const text = quoteText({
    ...q,
    lines: [{ key: "g", itemId: "ede850a9", name: "קורס כוכב 1+2 חבילת זהב", note: "איסוף", qty: 1, price: 2371 }],
  });
  assert.ok(text.includes(GOLD_GIFT_LINE));
  assert.ok(text.includes("הערות פריט: איסוף"));
  const other = quoteText(q);
  assert.equal(other.includes(GOLD_GIFT_LINE), false);
});

test("mail goes to the customer with the quote number in the subject", () => {
  assert.equal(customerEmail(q), "iritmaoz@ortaltour.co.il");
  assert.equal(mailSubject(q), "הצעת מחיר מס׳ 261209-1147");
  const mail = mailtoUrl(q);
  assert.ok(mail.startsWith("mailto:iritmaoz@ortaltour.co.il?subject="));
  assert.ok(decodeURIComponent(mail.split("subject=")[1].split("&")[0]).includes("261209-1147"));
  const gmail = gmailComposeUrl(q);
  assert.ok(gmail.startsWith("https://mail.google.com/mail/?view=cm&fs=1&to=iritmaoz%40ortaltour.co.il&su="));
  assert.ok(decodeURIComponent(gmail.split("su=")[1].split("&")[0]).includes("הצעת מחיר"));
});
