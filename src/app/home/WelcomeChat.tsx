"use client";

import { useEffect, useRef, useState } from "react";
import { PRIVACY_NOTE, READY_QUESTIONS, WELCOME_TEXT } from "@/lib/welcomeChat/copy";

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

type Turn = {
  id: number;
  role: "user" | "assistant";
  content: string;
  /** Set on the answer to a ready-question banner; that answer gets an X to dismiss it. */
  dismissible?: boolean;
};

const isReadyQuestion = (text: string) => (READY_QUESTIONS as readonly string[]).includes(text.trim());

export function WelcomeChat({ defaultOpen = true }: { defaultOpen?: boolean } = {}) {
  const [open, setOpen] = useState(defaultOpen);
  const [turns, setTurns] = useState<Turn[]>([{ id: 0, role: "assistant", content: WELCOME_TEXT }]);
  const nextId = useRef(1);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  // Banners hide while a banner question and its answer are on screen, and come back once that answer is closed.
  const bannerAnswerShown = turns.some(turn => turn.dismissible);
  const bannerPending = busy && turns.at(-1)?.role === "user" && isReadyQuestion(turns.at(-1)?.content ?? "");
  const showBanners = !bannerAnswerShown && !bannerPending;

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [turns, busy, open]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || busy) return;
    const fromBanner = isReadyQuestion(content);
    const next = [...turns, { id: nextId.current++, role: "user" as const, content }];
    setTurns(next);
    setDraft("");
    setBusy(true);
    try {
      const response = await fetch("/api/welcome-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next }),
      });
      const payload = (await response.json()) as { reply?: string };
      const reply = payload.reply?.trim() || "לא הצלחתי לענות כרגע. אפשר לנסות שוב, או להתקשר ל-054-2444505.";
      setTurns(current => [...current, { id: nextId.current++, role: "assistant", content: reply, dismissible: fromBanner }]);
    } catch {
      setTurns(current => [
        ...current,
        { id: nextId.current++, role: "assistant", content: "לא הצלחתי לענות כרגע. אפשר לנסות שוב, או להתקשר ל-054-2444505.", dismissible: fromBanner },
      ]);
    } finally {
      setBusy(false);
    }
  }

  function dismissAnswer(id: number) {
    setTurns(current => {
      const index = current.findIndex(turn => turn.id === id);
      if (index < 0) return current;
      const before = current[index - 1];
      // Remove the banner question together with its answer.
      const dropQuestion = before?.role === "user" && isReadyQuestion(before.content);
      return current.filter((_, i) => i !== index && !(dropQuestion && i === index - 1));
    });
  }

  if (!open) {
    return (
      <div className="wc is-min">
        <button type="button" className="wc-launch" onClick={() => setOpen(true)} aria-label="פתיחת שיחה עם איציק" data-testid="welcome-chat-open">
          <img className="wc-ava wc-ava-launch" src="/images/itzik-avatar.jpg" alt="" width={34} height={34} />
          <span>איציק</span>
        </button>
      </div>
    );
  }

  return (
    <section className="wc is-open" role="dialog" aria-label="שיחה עם איציק" data-testid="welcome-chat">
      <header className="wc-head">
        <img className="wc-ava" src="/images/itzik-avatar.jpg" alt="" width={36} height={36} />
        <span className="wc-who">
          <strong>איציק</strong>
          <small>אטרקציות באילת 360</small>
        </span>
        <button type="button" className="wc-x" onClick={() => setOpen(false)} aria-label="סגירת השיחה" data-testid="welcome-chat-close">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </header>
      <div className="wc-log" ref={listRef} data-testid="welcome-chat-log">
        {turns.map(turn =>
          turn.dismissible ? (
            <div key={turn.id} className="wc-answer" data-testid="welcome-chat-banner-answer">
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
            <p key={turn.id} className={turn.role === "user" ? "wc-msg me" : "wc-msg"}>
              {linkify(turn.content)}
            </p>
          ),
        )}
        {busy ? <p className="wc-msg wc-wait">איציק כותב…</p> : null}
        {showBanners ? (
          <div className="wc-chips">
            {READY_QUESTIONS.map(suggestion => (
              <button key={suggestion} type="button" className="wc-chip" onClick={() => send(suggestion)}>
                {suggestion}
              </button>
            ))}
          </div>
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
          onChange={event => setDraft(event.target.value)}
          placeholder="כתבו לאיציק…"
          aria-label="הודעה לאיציק"
          maxLength={500}
          data-testid="welcome-chat-input"
          enterKeyHint="send"
        />
        <button type="submit" className="wc-send" disabled={busy || !draft.trim()} data-testid="welcome-chat-send">
          שליחה
        </button>
      </form>
      <p className="wc-note" data-testid="welcome-chat-privacy">{PRIVACY_NOTE}</p>
    </section>
  );
}
