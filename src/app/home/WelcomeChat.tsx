"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { chatCopy, isReadyQuestionText, isWelcomeText } from "@/lib/welcomeChat/copy";
import { chatLocaleFromPath, type ChatLocale } from "@/lib/welcomeChat/locale";
import {
  loadSharedChat,
  loadSharedChatOpen,
  onSharedChat,
  onSharedChatOpen,
  publishSharedChat,
  publishSharedChatOpen,
  type ChatTurn,
} from "@/lib/welcomeChat/sharedState";
import { waitUntilThinkingDone } from "@/lib/welcomeChat/thinking";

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

const isReadyQuestion = (text: string) => isReadyQuestionText(text);

const initialTurns = (locale: ChatLocale): Turn[] => [{ id: 0, role: "assistant", content: chatCopy(locale).welcome }];

function isAbortError(error: unknown) {
  return error instanceof DOMException && error.name === "AbortError";
}

/** If the visitor only saw the greeting, swap it when the site language changes. */
function localizeGreeting(turns: Turn[], locale: ChatLocale): Turn[] {
  if (turns.length !== 1 || turns[0].role !== "assistant" || !isWelcomeText(turns[0].content)) return turns;
  const welcome = chatCopy(locale).welcome;
  if (turns[0].content === welcome) return turns;
  return [{ ...turns[0], content: welcome }];
}

/**
 * `launcher`: closed state drawn by the site-wide floating button (SiteChatLauncher) instead of the home "איציק" pill.
 * `shared`: keep the conversation and draft in the tab's session storage, shared with the
 * other welcome-chat instance, so the conversation carries on when the visitor moves between pages.
 */
export function WelcomeChat({
  defaultOpen = true,
  launcher,
  shared = false,
  rememberOpen = false,
}: { defaultOpen?: boolean; launcher?: (open: () => void) => ReactNode; shared?: boolean; rememberOpen?: boolean } = {}) {
  const pathname = usePathname();
  const locale = chatLocaleFromPath(pathname);
  const copy = chatCopy(locale);
  const [open, setOpenState] = useState(defaultOpen);
  const [turns, setTurns] = useState<Turn[]>(() => initialTurns(locale));
  const nextId = useRef(1);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const hydrated = useRef(!shared);
  const busyRef = useRef(false);
  const requestSeq = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const mounted = useRef(true);
  const localeRef = useRef(locale);
  localeRef.current = locale;
  // Latest values, for updates that come from another instance.
  const turnsRef = useRef(turns);
  turnsRef.current = turns;
  const draftRef = useRef(draft);
  draftRef.current = draft;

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
      const nextTurns = localizeGreeting(saved.turns, localeRef.current);
      setTurns(nextTurns);
      nextId.current = saved.nextId;
      setDraft(saved.draft);
      if (nextTurns !== saved.turns) publishSharedChat({ turns: nextTurns, nextId: saved.nextId, draft: saved.draft });
    } else {
      setTurns(initialTurns(localeRef.current));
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
    setTurns(current => {
      const next = localizeGreeting(current, locale);
      if (next !== current && shared && hydrated.current) {
        publishSharedChat({ turns: next, nextId: nextId.current, draft: draftRef.current });
      }
      return next;
    });
  }, [locale, shared]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      requestSeq.current += 1;
      abortRef.current?.abort();
      abortRef.current = null;
      busyRef.current = false;
    };
  }, []);

  const save = (nextTurns: Turn[], nextDraft: string) => {
    if (shared && hydrated.current) publishSharedChat({ turns: nextTurns, nextId: nextId.current, draft: nextDraft });
  };

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [turns, busy, open]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || busyRef.current) return;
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
    const requestLocale = localeRef.current;
    const requestCopy = chatCopy(requestLocale);

    let reply: string;
    try {
      const response = await fetch("/api/welcome-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next, locale: requestLocale }),
        signal: controller.signal,
      });
      const payload = (await response.json()) as { reply?: string };
      reply = payload.reply?.trim() || requestCopy.fallback;
    } catch (error) {
      if (controller.signal.aborted || isAbortError(error) || requestId !== requestSeq.current) return;
      reply = requestCopy.fallback;
    }

    try {
      await waitUntilThinkingDone(startedAt, controller.signal);
    } catch (error) {
      if (controller.signal.aborted || isAbortError(error) || requestId !== requestSeq.current) return;
      reply = requestCopy.fallback;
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
    stopPending();
    setOpen(false);
  }

  if (!open) {
    if (launcher) return <>{launcher(() => setOpen(true))}</>;
    return (
      <div className="wc is-min">
        <button type="button" className="wc-launch" onClick={() => setOpen(true)} aria-label={copy.openLabel} data-testid="welcome-chat-open">
          <img className="wc-ava wc-ava-launch" src="/images/itzik-avatar.jpg" alt="" width={34} height={34} />
          <span>{copy.title}</span>
        </button>
      </div>
    );
  }

  return (
    <section className="wc is-open" role="dialog" aria-label={copy.dialogLabel} data-testid="welcome-chat" data-locale={locale} dir={locale === "en" ? "ltr" : "rtl"} lang={locale} aria-busy={busy}>
      <header className="wc-head">
        <img className="wc-ava" src="/images/itzik-avatar.jpg" alt="" width={36} height={36} />
        <span className="wc-who">
          <strong>{copy.title}</strong>
          <small>{copy.subtitle}</small>
        </span>
        <button type="button" className="wc-x" onClick={closeChat} aria-label={copy.close} data-testid="welcome-chat-close">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </header>
      {showBannersOf(turns, busy) ? (
        <div className="wc-chips" data-testid="welcome-chat-presets">
          {copy.readyQuestions.map(suggestion => (
            <button key={suggestion} type="button" className="wc-chip" disabled={busy} onClick={() => send(suggestion)}>
              {suggestion}
            </button>
          ))}
        </div>
      ) : null}
      <div className="wc-log" ref={listRef} data-testid="welcome-chat-log">
        {turns.map(turn =>
          turn.dismissible ? (
            <div key={turn.id} className="wc-answer" data-testid="welcome-chat-banner-answer">
              <p className="wc-msg">{linkify(turn.content)}</p>
              <button
                type="button"
                className="wc-answer-x"
                onClick={() => dismissAnswer(turn.id)}
                aria-label={copy.closeAnswer}
                title={copy.closeAnswer}
                data-testid="welcome-chat-answer-close"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          ) : (
            <p key={turn.id} className={turn.role === "user" ? "wc-msg me" : "wc-msg"}>
              {linkify(turn.content)}
            </p>
          ),
        )}
        {busy ? (
          <p className="wc-msg wc-wait" data-testid="welcome-chat-thinking" role="status" aria-live="polite">
            <span className="wc-wait-label">{copy.thinking}</span>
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
          onChange={event => changeDraft(event.target.value)}
          placeholder={copy.placeholder}
          aria-label={copy.inputLabel}
          maxLength={500}
          data-testid="welcome-chat-input"
          enterKeyHint="send"
        />
        <button type="submit" className="wc-send" disabled={busy || !draft.trim()} data-testid="welcome-chat-send">
          {copy.send}
        </button>
      </form>
      <p className="wc-note" data-testid="welcome-chat-privacy">{copy.privacy}</p>
    </section>
  );
}

/** Banners hide while a reply is pending, and while a banner question and its answer are on screen. */
function showBannersOf(turns: Turn[], busy: boolean) {
  if (busy) return false;
  const bannerAnswerShown = turns.some(turn => turn.dismissible);
  return !bannerAnswerShown;
}
