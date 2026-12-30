import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  SPEECH_DENIED,
  SPEECH_EMPTY,
  SPEECH_FAILED,
  SPEECH_LANG,
  speechErrorNote,
  speechRecognitionCtor,
  speechSupported,
  transcriptOf,
} from "./speech";

const chat = readFileSync("src/app/home/WelcomeChat.tsx", "utf8");
const chromeCss = readFileSync("src/app/home/welcomeChatChrome.css", "utf8");

test("speech helpers read Hebrew interim and final transcripts", () => {
  assert.equal(SPEECH_LANG, "he-IL");
  assert.equal(speechSupported({}), false);
  assert.equal(speechSupported({ webkitSpeechRecognition: class {} as never }), true);
  assert.equal(typeof speechRecognitionCtor({ SpeechRecognition: class {} as never }), "function");

  const live = transcriptOf({
    results: [
      { isFinal: true, 0: { transcript: "כמה עולה" } },
      { isFinal: false, 0: { transcript: "שנורקל" } },
    ],
  });
  assert.equal(live.text, "כמה עולה שנורקל");
  assert.equal(live.finalText, "כמה עולה");

  assert.equal(speechErrorNote("not-allowed"), SPEECH_DENIED);
  assert.equal(speechErrorNote("no-speech"), SPEECH_EMPTY);
  assert.equal(speechErrorNote("network"), SPEECH_FAILED);
});

test("the chat mic uses browser speech recognition and hides when it is missing", () => {
  assert.match(chat, /data-testid="welcome-chat-mic"/);
  assert.match(chat, /speechRecognitionCtor/);
  assert.match(chat, /rec\.lang = SPEECH_LANG/);
  assert.match(chat, /rec\.interimResults = true/);
  assert.match(chat, /canSpeak \?/);
  assert.match(chat, /aria-label=\{listening \? "עצירת ההקלטה" : "שאלה בקול"\}/);
  assert.doesNotMatch(chat, /MediaRecorder/);
  assert.doesNotMatch(chat, /speechSynthesis/);
  assert.match(chromeCss, /\.eilat360 \.wc-mic/);
  assert.match(chromeCss, /\.wc-mic\.is-recording/);
  assert.match(chromeCss, /#e3f5f4/);
  assert.match(chromeCss, /#cbeae8/);
  assert.match(chromeCss, /#0b4f5e/);
  assert.match(chromeCss, /wc-mic-pulse/);
});
