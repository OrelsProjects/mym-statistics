/**
 * The welcome chat conversation, shared between the home-page chat and the site-wide floating chat
 * for the current browser tab (session storage). Nothing is sent to the server or kept after the tab closes.
 * The home chat and the floating chat are never on screen together, so they hand the conversation over
 * through this module (and through storage across full page loads).
 */

export type ChatTurn = {
  id: number;
  role: "user" | "assistant";
  content: string;
  dismissible?: boolean;
};

export type SharedChat = {
  turns: ChatTurn[];
  nextId: number;
  draft: string;
  /** Floating chat only: whether its panel was open. */
  open?: boolean;
};

const CHAT_KEY = "054-welcome-chat";
const OPEN_KEY = "054-welcome-chat-float-open";
const listeners = new Set<(state: SharedChat) => void>();
const openListeners = new Set<(open: boolean) => void>();
let memory: SharedChat | null = null;

function validTurns(value: unknown): value is ChatTurn[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.length <= 200 &&
    value.every(
      t =>
        t &&
        typeof t === "object" &&
        typeof (t as ChatTurn).id === "number" &&
        ((t as ChatTurn).role === "user" || (t as ChatTurn).role === "assistant") &&
        typeof (t as ChatTurn).content === "string",
    )
  );
}

export function loadSharedChat(): SharedChat | null {
  if (memory) return memory;
  try {
    const raw = sessionStorage.getItem(CHAT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SharedChat>;
    if (!validTurns(parsed.turns)) return null;
    const maxId = parsed.turns.reduce((m, t) => Math.max(m, t.id), 0);
    memory = {
      turns: parsed.turns,
      nextId: typeof parsed.nextId === "number" && parsed.nextId > maxId ? parsed.nextId : maxId + 1,
      draft: typeof parsed.draft === "string" ? parsed.draft.slice(0, 500) : "",
    };
    return memory;
  } catch {
    return null;
  }
}

/** Drop the tab conversation so a reset starts from the greeting again. */
export function clearSharedChat() {
  memory = null;
  try {
    sessionStorage.removeItem(CHAT_KEY);
  } catch {
    /* storage blocked */
  }
}

export function publishSharedChat(state: SharedChat) {
  memory = { turns: state.turns, nextId: state.nextId, draft: state.draft };
  try {
    sessionStorage.setItem(CHAT_KEY, JSON.stringify(memory));
  } catch {
    /* storage blocked: the in-memory copy still carries the conversation across client-side navigation */
  }
  listeners.forEach(fn => fn(memory as SharedChat));
}

export function onSharedChat(fn: (state: SharedChat) => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function loadSharedChatOpen(): boolean | null {
  try {
    const raw = sessionStorage.getItem(OPEN_KEY);
    return raw === "1" ? true : raw === "0" ? false : null;
  } catch {
    return null;
  }
}

export function publishSharedChatOpen(open: boolean) {
  try {
    sessionStorage.setItem(OPEN_KEY, open ? "1" : "0");
  } catch {
    /* ignore */
  }
  openListeners.forEach(fn => fn(open));
}

export function onSharedChatOpen(fn: (open: boolean) => void) {
  openListeners.add(fn);
  return () => {
    openListeners.delete(fn);
  };
}
