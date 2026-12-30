"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { PRIVACY_NOTE, READY_QUESTIONS, THINKING_TEXT, WELCOME_TEXT } from "@/lib/welcomeChat/copy";
import {
  clearSharedChat,
  loadSharedChat,
  loadSharedChatOpen,
  onSharedChat,
  onSharedChatOpen,
  publishSharedChat,
  publishSharedChatOpen,
  type ChatTurn,
} from "@/lib/welcomeChat/sharedState";
import {
  SPEECH_EMPTY,
  SPEECH_FAILED,
  SPEECH_LANG,
  speechErrorNote,
  speechRecognitionCtor,
  speechSupported,
  transcriptOf,
  type SpeechRecognitionLike,
} from "@/lib/welcomeChat/speech";
import { waitUntilThinkingDone } from "@/lib/welcomeChat/thinking";
import { useWelcomeChatChrome } from "@/lib/welcomeChat/useWelcomeChatChrome";
import "./welcomeChatChrome.css";

export type WelcomeChatLauncherApi = {
  open: () => void;
  onPointerDown: ReturnType<typeof useWelcomeChatChrome>["launcherDrag"]["onPointerDown"];
  consumeClick: () => boolean;
};

const FALLBACK_REPLY = "לא הצלחתי לענות כרגע. אפשר לנסות שוב, או להתקשר ל-054-2444505.";

/** Turns URLs in a chat message into clickable links that open the booking page in a new tab. */
function linkify(text: string) {
  const parts = text.split(/(https?:\/\/[^\s]+)/g);
  return parts.map((part, i) => {
    if (!/^https?:\/\//.test(part)) return part;
    const url = part.replace(/[.,;:!?)]+$/, "");
    return (
      <span key={i}>
        <a href={url} target="_blank" rel="noopener noreferrer" className="wc-link" dir="ltr">
          {url}
        </a>
        {part.slice(url.length)}
      </span>
    );
  });
}

type Turn = ChatTurn;

const isReadyQuestion = (text: string) => (READY_QUESTIONS as readonly string[]).includes(text.trim());

const initialTurns = (): Turn[] => [{ id: 0, role: "assistant", content: WELCOME_TEXT }];

function isAbortError(error: unknown) {
  return error instanceof DOMException && error.name === "AbortError";
}

/**
 * `launcher`: closed state drawn by the site-wide floating button (SiteChatLauncher) instead of the home "איציק" pill.
 * `shared`: keep the conversation and draft in the tab's session storage, shared with the
 * other welcome-chat instance, so the conversation carries on when the visitor moves between pages.
 * `floatChrome`: desktop enlarge / corner resize and long-press drag. Off on /ipad, which never mounts this widget.
 */
export function WelcomeChat({
  defaultOpen = true,
  launcher,
  shared = false,
  rememberOpen = false,
  floatChrome = false,
}: {
  defaultOpen?: boolean;
  launcher?: (api: WelcomeChatLauncherApi) => ReactNode;
  shared?: boolean;
  rememberOpen?: boolean;
  floatChrome?: boolean;
} = {}) {
  const [open, setOpenState] = useState(defaultOpen);
  const [turns, setTurns] = useState<Turn[]>(initialTurns);
  const nextId = useRef(1);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [phone, setPhone] = useState(false);
  const [canSpeak, setCanSpeak] = useState(false);
  const [listening, setListening] = useState(false);
  const [speechNote, setSpeechNote] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const heardRef = useRef("");
  const listenGen = useRef(0);
  const hydrated = useRef(!shared);
  const busyRef = useRef(false);
  const requestSeq = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const mounted = useRef(true);
  // Latest values, for updates that come from another instance.
  const turnsRef = useRef(turns);
  turnsRef.current = turns;
  const draftRef = useRef(draft);
  draftRef.current = draft;
  const chromeAnchor = useRef<HTMLElement | null>(null);
  const chrome = useWelcomeChatChrome(floatChrome, open, chromeAnchor);

  const setOpen = (value: boolean) => {
    setOpenState(value);
    if (rememberOpen) publishSharedChatOpen(value);
  };

  const stopPending = () => {
    requestSeq.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    busyRef.current = false;
    if (mounted.current) setBusy(false);
  };

  // Shared conversation: restore it after mount (session storage is not available on the server).
  useEffect(() => {
    if (!shared) return;
    const saved = loadSharedChat();
    if (saved) {
      setTurns(saved.turns);
      nextId.current = saved.nextId;
      setDraft(saved.draft);
    }
    if (rememberOpen) {
      const savedOpen = loadSharedChatOpen();
      if (savedOpen !== null) setOpenState(savedOpen);
    }
    hydrated.current = true;
    const offChat = onSharedChat(state => {
      setTurns(state.turns);
      nextId.current = Math.max(nextId.current, state.nextId);
      setDraft(state.draft);
    });
    const offOpen = rememberOpen ? onSharedChatOpen(value => setOpenState(value)) : () => {};
    return () => {
      offChat();
      offOpen();
    };
  }, [shared, rememberOpen]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      requestSeq.current += 1;
      abortRef.current?.abort();
      abortRef.current = null;
      busyRef.current = false;
      const rec = recognitionRef.current;
      recognitionRef.current = null;
      listenGen.current += 1;
      if (rec) {
        rec.onresult = null;
        rec.onerror = null;
        rec.onend = null;
        try {
          rec.abort();
        } catch {
          /* Recognition may already have ended. */
        }
      }
    };
  }, []);

  const save = (nextTurns: Turn[], nextDraft: string) => {
    if (shared && hydrated.current) publishSharedChat({ turns: nextTurns, nextId: nextId.current, draft: nextDraft });
  };

  useEffect(() => {
    setCanSpeak(speechSupported());
    const syncPhone = () => setPhone(window.innerWidth < 768);
    syncPhone();
    window.addEventListener("resize", syncPhone);
    return () => window.removeEventListener("resize", syncPhone);
  }, []);

  useEffect(() => {
    if (!open) {
      document.documentElement.style.removeProperty("--wc-mobile-top");
      document.documentElement.style.removeProperty("--wc-mobile-height");
      return;
    }
    const applyViewport = () => {
      if (window.innerWidth >= 768) {
        document.documentElement.style.removeProperty("--wc-mobile-top");
        document.documentElement.style.removeProperty("--wc-mobile-height");
        return;
      }
      const view = window.visualViewport;
      const height = view?.height ?? window.innerHeight;
      const offset = view?.offsetTop ?? 0;
      const gap = Math.max(Math.round(height * 0.12), 56);
      const bottomPad = 8;
      document.documentElement.style.setProperty("--wc-mobile-top", `${Math.round(offset + gap)}px`);
      document.documentElement.style.setProperty("--wc-mobile-height", `${Math.max(280, Math.round(height - gap - bottomPad))}px`);
    };
    applyViewport();
    window.visualViewport?.addEventListener("resize", applyViewport);
    window.visualViewport?.addEventListener("scroll", applyViewport);
    window.addEventListener("resize", applyViewport);
    return () => {
      window.visualViewport?.removeEventListener("resize", applyViewport);
      window.visualViewport?.removeEventListener("scroll", applyViewport);
      window.removeEventListener("resize", applyViewport);
      document.documentElement.style.removeProperty("--wc-mobile-top");
      document.documentElement.style.removeProperty("--wc-mobile-height");
    };
  }, [open]);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const lastBot = [...turns].reverse().find(turn => turn.role === "assistant" && turn.id !== 0);
    if (phone && lastBot && !busy) {
      const node = list.querySelector<HTMLElement>(`[data-turn-id="${lastBot.id}"]`);
      if (node) {
        const listTop = list.getBoundingClientRect().top;
        const nodeTop = node.getBoundingClientRect().top;
        list.scrollTop += nodeTop - listTop - 8;
        return;
      }
    }
    list.scrollTop = list.scrollHeight;
  }, [turns, busy, open, phone]);

  function stopListening(abort: boolean) {
    const rec = recognitionRef.current;
    recognitionRef.current = null;
    listenGen.current += 1;
    heardRef.current = "";
    if (rec) {
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      try {
        if (abort) rec.abort();
        else rec.stop();
      } catch {
        /* The browser already ended this recognition session. */
      }
    }
    setListening(false);
  }

  function toggleListen() {
    if (listening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        stopListening(true);
      }
      return;
    }
    const Ctor = speechRecognitionCtor();
    if (!Ctor || busyRef.current) return;
    setSpeechNote("");
    heardRef.current = "";
    const rec = new Ctor();
    rec.lang = SPEECH_LANG;
    rec.interimResults = true;
    rec.continuous = false;
    const gen = ++listenGen.current;
    recognitionRef.current = rec;
    rec.onresult = event => {
      if (gen !== listenGen.current) return;
      const { text } = transcriptOf(event);
      if (!text) return;
      heardRef.current = text.slice(0, 500);
      changeDraft(heardRef.current);
    };
    rec.onerror = event => {
      if (gen !== listenGen.current) return;
      if (event.error === "aborted") return;
      heardRef.current = "";
      setSpeechNote(speechErrorNote(event.error));
    };
    rec.onend = () => {
      if (gen !== listenGen.current) return;
      recognitionRef.current = null;
      setListening(false);
      const text = heardRef.current.trim();
      heardRef.current = "";
      if (text) {
        void send(text);
        return;
      }
      setSpeechNote(current => current || SPEECH_EMPTY);
    };
    try {
      rec.start();
      setListening(true);
    } catch {
      recognitionRef.current = null;
      setListening(false);
      setSpeechNote(SPEECH_FAILED);
    }
  }

  async function send(text: string) {
    const content = text.trim();
    if (!content || busyRef.current) return;
    stopListening(true);
    setSpeechNote("");
    busyRef.current = true;
    const fromBanner = isReadyQuestion(content);
    const next = [...turnsRef.current, { id: nextId.current++, role: "user" as const, content }];
    setTurns(next);
    setDraft("");
    save(next, "");
    setBusy(true);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const requestId = ++requestSeq.current;
    const startedAt = Date.now();

    let reply: string;
    try {
      const response = await fetch("/api/welcome-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next }),
        signal: controller.signal,
      });
      const payload = (await response.json()) as { reply?: string };
      reply = payload.reply?.trim() || FALLBACK_REPLY;
    } catch (error) {
      if (controller.signal.aborted || isAbortError(error) || requestId !== requestSeq.current) return;
      reply = FALLBACK_REPLY;
    }

    try {
      await waitUntilThinkingDone(startedAt, controller.signal);
    } catch (error) {
      if (controller.signal.aborted || isAbortError(error) || requestId !== requestSeq.current) return;
      reply = FALLBACK_REPLY;
    }

    if (!mounted.current || controller.signal.aborted || requestId !== requestSeq.current) return;

    // Continue from the conversation as it is now (it may have been restored or changed meanwhile).
    const current = shared ? turnsRef.current : next;
    const asked = next[next.length - 1];
    const base = current.some(t => t.id === asked.id) ? current : [...current, asked];
    const result = [...base, { id: nextId.current++, role: "assistant" as const, content: reply, dismissible: fromBanner }];
    setTurns(result);
    save(result, draftRef.current);
    busyRef.current = false;
    setBusy(false);
    if (abortRef.current === controller) abortRef.current = null;
  }

  function dismissAnswer(id: number) {
    setTurns(current => {
      const index = current.findIndex(turn => turn.id === id);
      if (index < 0) return current;
      const before = current[index - 1];
      // Remove the banner question together with its answer.
      const dropQuestion = before?.role === "user" && isReadyQuestion(before.content);
      const result = current.filter((_, i) => i !== index && !(dropQuestion && i === index - 1));
      save(result, draftRef.current);
      return result;
    });
  }

  function changeDraft(value: string) {
    setDraft(value);
    save(turnsRef.current, value);
  }

  function closeChat() {
    stopListening(true);
    stopPending();
    setOpen(false);
  }

  function stopHeaderButtonDrag(event: ReactPointerEvent<HTMLButtonElement>) {
    event.stopPropagation();
  }

  function resetConversation() {
    stopListening(true);
    setSpeechNote("");
    stopPending();
    const fresh = initialTurns();
    nextId.current = 1;
    setTurns(fresh);
    setDraft("");
    if (shared) {
      clearSharedChat();
      publishSharedChat({ turns: fresh, nextId: 1, draft: "" });
    }
    chrome.resetChrome();
  }

  const hasUserTurns = turns.some(turn => turn.role === "user");
  const showReset = hasUserTurns || chrome.placed;

  const openChat = () => setOpen(true);

  if (!open) {
    if (launcher) {
      return (
        <span
          style={{ display: "contents" }}
          ref={node => {
            chromeAnchor.current = (node?.closest(".site-chat-launcher") as HTMLElement | null) ?? node;
          }}
        >
          {launcher({
            open: openChat,
            onPointerDown: chrome.launcherDrag.onPointerDown,
            consumeClick: chrome.launcherDrag.consumeClick,
          })}
        </span>
      );
    }
    return (
      <div
        className={`wc is-min${floatChrome ? " has-float-chrome" : ""}${chrome.dragging ? " is-dragging" : ""}`}
        ref={node => {
          chromeAnchor.current = node;
        }}
      >
        <button
          type="button"
          className="wc-launch"
          onPointerDown={floatChrome ? chrome.launcherDrag.onPointerDown : undefined}
          onClick={() => {
            if (chrome.launcherDrag.consumeClick()) return;
            openChat();
          }}
          aria-label="פתיחת שיחה עם איציק"
          data-testid="welcome-chat-open"
        >
          <img className="wc-ava wc-ava-launch" src="/images/itzik-avatar.jpg" alt="" width={34} height={34} />
          <span>איציק</span>
        </button>
      </div>
    );
  }

  return (
    <section
      className={`wc is-open${floatChrome ? " has-float-chrome" : ""}${chrome.expanded ? " is-expanded" : ""}${chrome.dragging ? " is-dragging" : ""}`}
      role="dialog"
      aria-label="שיחה עם איציק"
      data-testid="welcome-chat"
      aria-busy={busy}
      ref={node => {
        chromeAnchor.current = node;
      }}
    >
      <header
        className="wc-head"
        onPointerDown={floatChrome ? chrome.headerDrag.onPointerDown : undefined}
        title={floatChrome ? "לחיצה ארוכה להזזת השיחה" : undefined}
      >
        <img className="wc-ava" src="/images/itzik-avatar.jpg" alt="" width={36} height={36} />
        <span className="wc-who">
          <strong>איציק</strong>
          <small>אטרקציות באילת 360</small>
        </span>
        {showReset ? (
          <button
            type="button"
            className="wc-reset"
            onPointerDown={stopHeaderButtonDrag}
            onClick={resetConversation}
            aria-label="איפוס השיחה"
            data-testid="welcome-chat-reset"
          >
            איפוס
          </button>
        ) : null}
        {chrome.desktop ? (
          <button
            type="button"
            className="wc-expand"
            onPointerDown={stopHeaderButtonDrag}
            onClick={chrome.toggleExpanded}
            aria-label={chrome.expanded ? "הקטנת חלון השיחה" : "הגדלת חלון השיחה"}
            aria-pressed={chrome.expanded}
            data-testid="welcome-chat-expand"
          >
            {chrome.expanded ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M9 9H5V5M15 9h4V5M9 15H5v4M15 15h4v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M9 5H5v4M15 5h4v4M9 19H5v-4M15 19h4v-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </button>
        ) : null}
        <button type="button" className="wc-x" onPointerDown={stopHeaderButtonDrag} onClick={closeChat} aria-label="סגירת השיחה" data-testid="welcome-chat-close">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </header>
      {showBannersOf(turns, busy, phone) ? (
        <div className="wc-chips" data-testid="welcome-chat-presets">
          {READY_QUESTIONS.map(suggestion => (
            <button key={suggestion} type="button" className="wc-chip" disabled={busy} onClick={() => send(suggestion)}>
              {suggestion}
            </button>
          ))}
        </div>
      ) : null}
      <div className="wc-log" ref={listRef} data-testid="welcome-chat-log">
        {turns.map(turn =>
          turn.dismissible ? (
            <div key={turn.id} className="wc-answer" data-turn-id={turn.id} data-testid="welcome-chat-banner-answer">
              <p className="wc-msg">{linkify(turn.content)}</p>
              <button
                type="button"
                className="wc-answer-x"
                onClick={() => dismissAnswer(turn.id)}
                aria-label="סגירת התשובה"
                title="סגירת התשובה"
                data-testid="welcome-chat-answer-close"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          ) : (
            <p key={turn.id} className={turn.role === "user" ? "wc-msg me" : "wc-msg"} data-turn-id={turn.id}>
              {linkify(turn.content)}
            </p>
          ),
        )}
        {busy ? (
          <p className="wc-msg wc-wait" data-testid="welcome-chat-thinking" role="status" aria-live="polite">
            <span className="wc-wait-label">{THINKING_TEXT}</span>
            <span className="wc-wait-dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          </p>
        ) : null}
      </div>
      <form
        className="wc-form"
        onSubmit={event => {
          event.preventDefault();
          void send(draft);
        }}
      >
        <input
          className="wc-input"
          value={draft}
          onChange={event => {
            if (listening) stopListening(true);
            changeDraft(event.target.value);
          }}
          placeholder="כתבו לאיציק…"
          aria-label="הודעה לאיציק"
          maxLength={500}
          data-testid="welcome-chat-input"
          enterKeyHint="send"
        />
        {canSpeak ? (
          <button
            type="button"
            className={`wc-mic${listening ? " is-recording" : ""}`}
            onClick={toggleListen}
            disabled={busy}
            aria-label={listening ? "עצירת ההקלטה" : "שאלה בקול"}
            aria-pressed={listening}
            data-testid="welcome-chat-mic"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="9" y="3" width="6" height="11" rx="3" stroke="currentColor" strokeWidth="1.8" />
              <path d="M6.5 11.5a5.5 5.5 0 0 0 11 0M12 17v3.5M9 20.5h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        ) : null}
        <button type="submit" className="wc-send" disabled={busy || !draft.trim()} data-testid="welcome-chat-send">
          שליחה
        </button>
      </form>
      {speechNote ? (
        <p className="wc-speech-note" data-testid="welcome-chat-speech-note" role="status">
          {speechNote}
        </p>
      ) : null}
      <p className="wc-note" data-testid="welcome-chat-privacy">{PRIVACY_NOTE}</p>
      {chrome.desktop ? (
        <>
          <button
            type="button"
            className="wc-resize wc-resize-se"
            data-corner="se"
            aria-label="שינוי גודל חלון השיחה מהפינה"
            data-testid="welcome-chat-resize"
            onPointerDown={chrome.onResizePointerDown}
          />
          <button
            type="button"
            className="wc-resize wc-resize-sw"
            data-corner="sw"
            aria-label="שינוי גודל חלון השיחה מהפינה הנגדית"
            onPointerDown={chrome.onResizePointerDown}
          />
        </>
      ) : null}
    </section>
  );
}

/** Banners hide while a reply is pending, and while a banner question and its answer are on screen.
 *  On a phone they also hide after the first visitor message, and return after reset. */
function showBannersOf(turns: Turn[], busy: boolean, phone: boolean) {
  if (busy) return false;
  if (phone && turns.some(turn => turn.role === "user")) return false;
  const bannerAnswerShown = turns.some(turn => turn.dismissible);
  return !bannerAnswerShown;
}
