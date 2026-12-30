import test from "node:test";
import assert from "node:assert/strict";
import { retrieveSite, retrievalContext, searchTerms, stripHebrewPrefix, withRegularPrices, withRetrievedLinks } from "./retrieve";

function titles(question: string, limit = 6): string {
  return retrieveSite(question, limit)
    .map(hit => hit.title)
    .join(" | ");
}

test("Hebrew prefixes and spelling variants expand for search", () => {
  assert.equal(stripHebrewPrefix("לשנירקול"), "שנירקול");
  assert.equal(stripHebrewPrefix("שהקורס"), "קורס");
  assert.equal(stripHebrewPrefix("שייט"), "שייט");
  assert.equal(stripHebrewPrefix("לילה"), "לילה");
  const nitrox = searchTerms("קורס ניטרוקס");
  assert.ok(nitrox.includes("ניטרוקס"));
  assert.ok(nitrox.includes("נייטרוקס"));
});

test("retriever finds snorkeling prices and product links", () => {
  const hits = retrieveSite("כמה עולה שנירקול?", 6);
  assert.ok(hits.length > 0);
  assert.ok(
    hits.some(hit => /שנירקול|שנורקל/.test(hit.title) && hit.price && /guided-snorkeling|snorkel-gear-set/.test(hit.url)),
    titles("כמה עולה שנירקול?"),
  );
  assert.ok(hits.every(hit => hit.url.startsWith("https://www.0542444505.com/")));
});

test("retriever finds jeep tours", () => {
  const hits = retrieveSite("יש טיול ג׳יפים?", 6);
  assert.ok(hits.some(hit => /ג.?יפ/.test(hit.title) && /jeep-tour|eilat-attractions/.test(hit.url)), titles("יש טיול ג׳יפים?"));
});

test("retriever finds the nitrox course despite the ניטרוקס spelling", () => {
  const hits = retrieveSite("קורס ניטרוקס", 6);
  assert.ok(hits.some(hit => /נייטרוקס|ניטרוקס/.test(hit.title) && /nitrox/.test(hit.url)), titles("קורס ניטרוקס"));
  assert.ok(hits[0] && /קורס נייטרוקס/.test(hits[0].title), titles("קורס ניטרוקס"));
});

test("retriever finds studio Rakefet", () => {
  const hits = retrieveSite("מה זה סטודיו רקפת?", 6);
  assert.ok(hits.some(hit => /סטודיו רקפת/.test(hit.title)), titles("מה זה סטודיו רקפת?"));
  assert.ok(hits.some(hit => /couples-studio|lodging|studio-rakefet/.test(hit.url)));
});

test("retriever finds night diving", () => {
  const hits = retrieveSite("צלילת לילה", 6);
  assert.ok(hits[0] && /לילה/.test(hits[0].title) && /night/.test(hits[0].url), titles("צלילת לילה"));
});

test("retrieval context includes public 054 urls and published prices", () => {
  const block = retrievalContext("קורס ניטרוקס");
  assert.match(block, /https:\/\/www\.0542444505\.com\/deepsiam\/diving-school\/specialisations\/nitrox/);
  assert.match(block, /מחיר:/);
  assert.doesNotMatch(block, /deepsiam\.co\.il\/he\//);
});

test("night dive price question retrieves the specialty with both prices", async () => {
  const { siteAnswer } = await import("./siteAnswer");
  const answer = siteAnswer("צלילת לילה כמה עולה?");
  assert.ok(answer);
  assert.match(answer!, /התמחות לילה/);
  assert.match(answer!, /2681\.25/);
  assert.match(answer!, /2,145/);
  assert.match(answer!, /night-limited-visibility/);
});

test("night specialty price lists the regular amount before the discount", () => {
  const hit = retrieveSite("צלילת לילה כמה עולה?", 3).find(item => /night-limited-visibility/.test(item.url));
  assert.ok(hit?.price);
  assert.match(hit!.price!, /₪2681\.25/);
  assert.match(hit!.price!, /לזכאי הנחה ₪2,145/);
  assert.ok(hit!.price!.indexOf("2681") < hit!.price!.indexOf("2,145"));
});

test("group snorkeling prices that the site marks per person keep לאדם", () => {
  const hits = retrieveSite("כמה עולה שנירקול?", 6);
  const group = hits.find(hit => /11-40/.test(hit.url));
  assert.ok(group?.price);
  assert.match(group!.price!, /לאדם/);
});

test("jeep retrieval lists only catalog jeep products", () => {
  const titles = retrieveSite("יש טיול ג׳יפים?", 8).map(hit => hit.title).join(" | ");
  assert.match(titles, /שעה וחצי/);
  assert.match(titles, /4 שעות/);
  assert.doesNotMatch(titles, /שעתיים|שלוש שעות/);
});

test("missing model links are filled from retrieved snippets", () => {
  const filled = withRetrievedLinks("יש שנירקול מודרך.", "כמה עולה שנירקול?");
  assert.match(filled, /https:\/\/www\.0542444505\.com\/eilat-attractions\//);
  const kept = withRetrievedLinks("הנה הקישור https://www.0542444505.com/eilat-attractions/snorkel-gear-set", "כמה עולה שנירקול?");
  assert.equal(kept, "הנה הקישור https://www.0542444505.com/eilat-attractions/snorkel-gear-set");
});

test("discount-only replies get the regular price from the snippet", () => {
  const filled = withRegularPrices("המחיר 2,145 ₪ לזכאי הנחה.", "צלילת לילה כמה עולה?");
  assert.match(filled, /2681\.25/);
  assert.match(filled, /night-limited-visibility/);
});
