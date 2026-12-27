import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { chatCopy, chatLocaleOf, hasHebrew } from "./locale";
import { answerLocalizedWelcome, ensureLocalizedReply } from "./localizedReply";

const HEBREW = /[\u0590-\u05FF]/;

describe("Deep Siam chat localization", () => {
  it("picks English and Russian only on the matching Deep Siam paths", () => {
    assert.equal(chatLocaleOf("/en/deepsiam"), "en");
    assert.equal(chatLocaleOf("/en/deepsiam/diving-school/basic-courses/ow"), "en");
    assert.equal(chatLocaleOf("/ru/deepsiam"), "ru");
    assert.equal(chatLocaleOf("/ru/deepsiam/insurance"), "ru");
    assert.equal(chatLocaleOf("/deepsiam"), "he");
    assert.equal(chatLocaleOf("/"), "he");
    assert.equal(chatLocaleOf("/lodging"), "he");
  });

  it("keeps Hebrew chat copy on Hebrew pages and localizes English and Russian chrome", () => {
    assert.match(chatCopy("he").welcome, HEBREW);
    assert.equal(chatCopy("he").dir, "rtl");
    assert.equal(hasHebrew(chatCopy("en").welcome + chatCopy("en").readyQuestions.join(" ") + chatCopy("en").placeholder + chatCopy("en").send), false);
    assert.equal(chatCopy("en").dir, "ltr");
    assert.equal(hasHebrew(chatCopy("ru").welcome + chatCopy("ru").readyQuestions.join(" ") + chatCopy("ru").placeholder + chatCopy("ru").send), false);
    assert.equal(chatCopy("ru").dir, "ltr");
    assert.match(chatCopy("ru").welcome, /[\u0400-\u04FF]/);
  });

  it("answers English and Russian dive questions without Hebrew", async () => {
    const en = await answerLocalizedWelcome([{ role: "user", content: "Where is the club?" }], "en");
    const ru = await answerLocalizedWelcome([{ role: "user", content: "Где находится клуб?" }], "ru");
    assert.equal(HEBREW.test(en), false, en);
    assert.equal(HEBREW.test(ru), false, ru);
    assert.match(en, /Coral Beach|Eilat|054-2444505/);
    assert.match(ru, /Эйлат|Кораллов|054-2444505/);
    assert.equal(ensureLocalizedReply("שלום", "en"), chatCopy("en").fallback);
  });

  it("uses Itzik's avatar and the AI label on the floating launcher", () => {
    const launcher = readFileSync("src/components/siteChat/SiteChatLauncher.tsx", "utf8");
    const chat = readFileSync("src/app/home/WelcomeChat.tsx", "utf8");
    assert.match(launcher, /itzik-avatar\.jpg/);
    assert.match(launcher, /launcherLabel/);
    assert.doesNotMatch(launcher, /<svg[\s\S]*speech|M5 5\.5h14/);
    assert.match(chat, /locale/);
    assert.match(chat, /JSON\.stringify\(\{ messages: next, locale \}\)/);
  });

  it("hides the Hebrew staff call banner on English and Russian Deep Siam pages", () => {
    const banner = readFileSync("src/providers/OngoingCallProvider.tsx", "utf8");
    const shell = readFileSync("src/providers/ContentProvider.tsx", "utf8");
    assert.match(banner, /hideOnPublicLocale/);
    assert.match(banner, /deepSiamLocaleOf\(pathname\) === "en"/);
    assert.match(shell, /user && !hideStaffNav && <SettingsComponent/);
  });
});
