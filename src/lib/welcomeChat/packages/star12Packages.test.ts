import test from "node:test";
import assert from "node:assert/strict";
import { star12GoldUrl, star12PackageAnswer, star12SavingsUrl, STAR12_GOLD_PACKAGE, STAR12_SAVINGS_PACKAGE } from "./star12Packages";
import { ownerFactAnswer } from "../ownerFacts";
import { answerWelcome } from "../reply";
import { knowledgeDocs } from "../knowledge";
import { retrieveSite } from "../retrieve";

const lookup = async () => ({ ok: false }) as never;

test("gold versus savings difference uses the owner package text and catalog links", async () => {
  const q = "מה ההבדל בין חבילת זהב לחבילת חיסכון?";
  const reply = star12PackageAnswer(q);
  assert.ok(reply);
  assert.match(reply!, /חבילת זהב/);
  assert.match(reply!, /חבילת חיסכון/);
  assert.match(reply!, /95 ש"ח ללילה/);
  assert.match(reply!, /145 ש"ח ללילה/);
  assert.match(reply!, /ווילת הצוללים/);
  assert.match(reply!, /עד 15 צלילות/);
  assert.equal(star12GoldUrl(), "https://www.0542444505.com/deepsiam/diving-school/basic-courses/ow-aa");
  assert.equal(star12SavingsUrl(), "https://www.0542444505.com/deepsiam/diving-school/basic-courses/ow-aa-basic-package");
  assert.match(reply!, /https:\/\/www\.0542444505\.com\/deepsiam\/diving-school\/basic-courses\/ow-aa/);
  assert.match(reply!, /ow-aa-basic-package/);
  assert.equal(ownerFactAnswer(q), reply);
  assert.doesNotMatch(reply!, /בערך בשליש/);
  assert.equal(await answerWelcome([{ role: "user", content: q }], lookup), reply);
  assert.match(ownerFactAnswer("מה ההבדל בין זהב לחיסכון?") ?? "", /בערך בשליש|95 ש"ח/);
});

test("a question about only one package returns only that package", () => {
  const gold = star12PackageAnswer("מה יש בחבילת זהב?");
  assert.ok(gold);
  assert.match(gold!, /חבילת זהב/);
  assert.doesNotMatch(gold!, /חבילת חיסכון\nחבילה בסיסית/);
  assert.match(gold!, /ow-aa$/m);
  assert.doesNotMatch(gold!, /ow-aa-basic-package/);

  const savings = star12PackageAnswer("מה כלול בחבילת חיסכון?");
  assert.ok(savings);
  assert.match(savings!, /חבילת חיסכון/);
  assert.doesNotMatch(savings!, /יתרונות בולטים/);
  assert.match(savings!, /ow-aa-basic-package/);
});

test("star 1+2 package text is in the retriever index", () => {
  const docs = knowledgeDocs();
  assert.ok(docs.some(doc => doc.id === "star12-packages" && doc.text.includes("ווילת הצוללים")));
  const hits = retrieveSite("מה ההבדל בין חבילת זהב לחבילת חיסכון?", 5);
  assert.ok(hits.some(hit => hit.id === "star12-packages" || /ow-aa/.test(hit.url)));
  assert.match(STAR12_GOLD_PACKAGE, /בווילת הצוללים/);
  assert.match(STAR12_SAVINGS_PACKAGE, /בווילת הצוללים/);
});
