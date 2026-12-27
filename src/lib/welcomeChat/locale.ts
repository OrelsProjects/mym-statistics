import { deepSiamLocaleOf, type DeepSiamLocale } from "@/lib/deepsiamLocale";

export type ChatLocale = DeepSiamLocale;

export type ChatCopy = {
  welcome: string;
  privacy: string;
  thinking: string;
  fallback: string;
  cannotConfirm: string;
  readyQuestions: readonly [string, string, string];
  headerName: string;
  headerSub: string;
  openChat: string;
  closeChat: string;
  closeAnswer: string;
  placeholder: string;
  inputLabel: string;
  send: string;
  launcherLabel: string;
  dialogLabel: string;
  dir: "rtl" | "ltr";
};

const HE: ChatCopy = {
  welcome: "אני איציק ואני יודע הכל האתר והפעילויות, מה תרצו לדעת?",
  privacy: "השיחה אוטומטית ואינה נשמרת.",
  thinking: "איציק חושב…",
  fallback: "לא הצלחתי לענות כרגע. אפשר לנסות שוב, או להתקשר ל-054-2444505.",
  cannotConfirm: "לא הצלחתי לאשר זמינות כרגע. אפשר להשאיר כאן שם וטלפון, או להתקשר ל-054-2444505. אני לא מנחש אם יש מקום.",
  readyQuestions: ["מתי יש צלילת היכרות?", "מתי יש צלילות מודרכות?", "מתי יש צלילת רענון?"],
  headerName: "איציק",
  headerSub: "אטרקציות באילת 360",
  openChat: "פתיחת צ'אט",
  closeChat: "סגירת השיחה",
  closeAnswer: "סגירת התשובה",
  placeholder: "כתבו לאיציק…",
  inputLabel: "הודעה לאיציק",
  send: "שליחה",
  launcherLabel: "AI",
  dialogLabel: "שיחה עם איציק",
  dir: "rtl",
};

const EN: ChatCopy = {
  welcome: "Hi, I'm Itzik. I know this site and the activities. What would you like to know?",
  privacy: "This chat is automatic and is not saved.",
  thinking: "Itzik is thinking…",
  fallback: "I could not answer just now. Please try again, or call 054-2444505.",
  cannotConfirm: "I could not confirm availability just now. You can leave a name and phone here, or call 054-2444505. I will not guess whether there is space.",
  readyQuestions: [
    "When is the next introductory dive?",
    "When are the next guided dives?",
    "When is the next refresher dive?",
  ],
  headerName: "Itzik",
  headerSub: "Deep Siam Dive Club",
  openChat: "Open AI chat",
  closeChat: "Close chat",
  closeAnswer: "Close this answer",
  placeholder: "Write to Itzik…",
  inputLabel: "Message to Itzik",
  send: "Send",
  launcherLabel: "AI",
  dialogLabel: "Chat with Itzik",
  dir: "ltr",
};

const RU: ChatCopy = {
  welcome: "Здравствуйте, я Ицик. Я знаю этот сайт и все активности. Чем могу помочь?",
  privacy: "Этот чат автоматический и не сохраняется.",
  thinking: "Ицик думает…",
  fallback: "Сейчас не получилось ответить. Попробуйте ещё раз или позвоните 054-2444505.",
  cannotConfirm: "Сейчас не удалось подтвердить наличие мест. Можно оставить имя и телефон здесь или позвонить 054-2444505. Я не буду гадать, есть ли место.",
  readyQuestions: [
    "Когда ближайшее пробное погружение?",
    "Когда ближайшие погружения с гидом?",
    "Когда ближайшее освежающее погружение?",
  ],
  headerName: "Ицик",
  headerSub: "Дайв-клуб Deep Siam",
  openChat: "Открыть AI-чат",
  closeChat: "Закрыть чат",
  closeAnswer: "Закрыть этот ответ",
  placeholder: "Напишите Ицику…",
  inputLabel: "Сообщение Ицику",
  send: "Отправить",
  launcherLabel: "AI",
  dialogLabel: "Чат с Ициком",
  dir: "ltr",
};

export function chatLocaleOf(path: string | null | undefined): ChatLocale {
  return deepSiamLocaleOf(path);
}

export function chatCopy(locale: ChatLocale): ChatCopy {
  if (locale === "en") return EN;
  if (locale === "ru") return RU;
  return HE;
}

export function parseChatLocale(value: unknown): ChatLocale {
  return value === "en" || value === "ru" || value === "he" ? value : "he";
}

const HEBREW = /[\u0590-\u05FF]/;

export function hasHebrew(text: string): boolean {
  return HEBREW.test(text);
}
