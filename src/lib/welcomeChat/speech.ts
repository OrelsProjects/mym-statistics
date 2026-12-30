/** Browser speech-to-text for the welcome chat. Hebrew only. No voice reply. */

export const SPEECH_LANG = "he-IL";
export const SPEECH_DENIED = "אין הרשאה למיקרופון. אפשר לכתוב את השאלה.";
export const SPEECH_EMPTY = "לא שמעתי שאלה. אפשר לנסות שוב.";
export const SPEECH_FAILED = "לא הצלחתי לשמוע. אפשר לכתוב את השאלה.";

type SpeechResultLike = {
  isFinal?: boolean;
  0?: { transcript?: string };
};

type SpeechEventLike = {
  resultIndex?: number;
  results?: ArrayLike<SpeechResultLike>;
};

export type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
};

type SpeechWindow = {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
};

export function speechRecognitionCtor(scope: SpeechWindow | undefined = typeof window === "undefined" ? undefined : (window as SpeechWindow)): (new () => SpeechRecognitionLike) | null {
  if (!scope) return null;
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition ?? null;
}

export function speechSupported(scope?: SpeechWindow): boolean {
  return speechRecognitionCtor(scope) != null;
}

/** Join final and interim pieces so the input can show the live Hebrew transcript. */
export function transcriptOf(event: SpeechEventLike): { text: string; finalText: string } {
  const results = event.results;
  if (!results) return { text: "", finalText: "" };
  let text = "";
  let finalText = "";
  for (let i = 0; i < results.length; i += 1) {
    const piece = results[i]?.[0]?.transcript?.trim() ?? "";
    if (!piece) continue;
    text = text ? `${text} ${piece}` : piece;
    if (results[i]?.isFinal) finalText = finalText ? `${finalText} ${piece}` : piece;
  }
  return { text: text.trim(), finalText: finalText.trim() };
}

export function speechErrorNote(error: string | undefined): string {
  if (error === "not-allowed" || error === "service-not-allowed") return SPEECH_DENIED;
  if (error === "no-speech") return SPEECH_EMPTY;
  return SPEECH_FAILED;
}
