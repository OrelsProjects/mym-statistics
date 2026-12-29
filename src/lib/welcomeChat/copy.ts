import type { ChatLocale } from "./locale";

/** Shown the moment the home-page widget opens. Not stored anywhere. */
export const WELCOME_TEXT =
  "אני איציק ואני יודע הכל האתר והפעילויות, מה תרצו לדעת?";

/** One line inside the widget. The chat is not written to the database. */
export const PRIVACY_NOTE = "השיחה אוטומטית ואינה נשמרת.";

/** Shown in the chat while a reply is being prepared. Masculine, matching Itzik. */
export const THINKING_TEXT = "איציק חושב…";

export const CANNOT_CONFIRM =
  "לא הצלחתי לאשר זמינות כרגע. אפשר להשאיר כאן שם וטלפון, או להתקשר ל-054-2444505. אני לא מנחש אם יש מקום.";

export const CLUB_PHONE = "054-2444505";

/** Ready-question banners. Each asks for availability in the next three days. */
export const READY_QUESTIONS = [
  "מתי יש צלילת היכרות?",
  "מתי יש צלילות מודרכות?",
  "מתי יש צלילת רענון?",
] as const;

export const WELCOME_TEXT_EN =
  "I'm Itzik and I know everything about the site and the activities. What would you like to know?";

export const PRIVACY_NOTE_EN = "This conversation is automatic and is not saved.";

export const THINKING_TEXT_EN = "Itzik is thinking…";

export const CANNOT_CONFIRM_EN =
  "I could not confirm availability right now. You can leave a name and phone number here, or call 054-2444505. I do not guess whether there is space.";

export const FALLBACK_REPLY = "לא הצלחתי לענות כרגע. אפשר לנסות שוב, או להתקשר ל-054-2444505.";

export const FALLBACK_REPLY_EN = "I could not answer right now. You can try again, or call 054-2444505.";

/** English ready-question banners. Same three public dive activities as the Hebrew banners. */
export const READY_QUESTIONS_EN = [
  "When is there an introductory dive?",
  "When are there guided dives?",
  "When is there a refresher dive?",
] as const;

export const BOOK_QUESTION_EN = "Would you like to book?";

export type ChatCopy = {
  welcome: string;
  privacy: string;
  thinking: string;
  cannotConfirm: string;
  fallback: string;
  readyQuestions: readonly string[];
  title: string;
  subtitle: string;
  placeholder: string;
  inputLabel: string;
  send: string;
  close: string;
  closeAnswer: string;
  dialogLabel: string;
  openLabel: string;
  launcher: string;
  bookQuestion: string;
};

const HE_COPY: ChatCopy = {
  welcome: WELCOME_TEXT,
  privacy: PRIVACY_NOTE,
  thinking: THINKING_TEXT,
  cannotConfirm: CANNOT_CONFIRM,
  fallback: FALLBACK_REPLY,
  readyQuestions: READY_QUESTIONS,
  title: "איציק",
  subtitle: "אטרקציות באילת 360",
  placeholder: "כתבו לאיציק…",
  inputLabel: "הודעה לאיציק",
  send: "שליחה",
  close: "סגירת השיחה",
  closeAnswer: "סגירת התשובה",
  dialogLabel: "שיחה עם איציק",
  openLabel: "פתיחת שיחה עם איציק",
  launcher: "צ'אט",
  bookQuestion: "תרצו להזמין?",
};

const EN_COPY: ChatCopy = {
  welcome: WELCOME_TEXT_EN,
  privacy: PRIVACY_NOTE_EN,
  thinking: THINKING_TEXT_EN,
  cannotConfirm: CANNOT_CONFIRM_EN,
  fallback: FALLBACK_REPLY_EN,
  readyQuestions: READY_QUESTIONS_EN,
  title: "Itzik",
  subtitle: "Eilat Attractions 360",
  placeholder: "Write to Itzik…",
  inputLabel: "Message to Itzik",
  send: "Send",
  close: "Close chat",
  closeAnswer: "Close this answer",
  dialogLabel: "Chat with Itzik",
  openLabel: "Open chat with Itzik",
  launcher: "Chat",
  bookQuestion: BOOK_QUESTION_EN,
};

export function chatCopy(locale: ChatLocale = "he"): ChatCopy {
  return locale === "en" ? EN_COPY : HE_COPY;
}

export function isReadyQuestionText(text: string): boolean {
  const trimmed = text.trim();
  return (READY_QUESTIONS as readonly string[]).includes(trimmed) || (READY_QUESTIONS_EN as readonly string[]).includes(trimmed);
}

export function isWelcomeText(text: string): boolean {
  return text === WELCOME_TEXT || text === WELCOME_TEXT_EN;
}
