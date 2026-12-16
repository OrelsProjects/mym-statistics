"use client";

import { useEffect, useRef, useState } from "react";
import { PRIVACY_NOTE, WELCOME_TEXT } from "@/lib/welcomeChat/copy";

type Turn = { role: "user" | "assistant"; content: string };

const SUGGESTIONS = ["יש צלילת היכרות היום?", "כמה עולה צלילת היכרות?", "צלילה מודרכת מחר"];

function ChatIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 16.5V7.8A2.8 2.8 0 0 1 7.8 5h8.4A2.8 2.8 0 0 1 19 7.8v5.2a2.8 2.8 0 0 1-2.8 2.8H9.2L5 19.2v-2.7Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M8.5 10h7M8.5 12.6h4.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

export function WelcomeChat({ defaultOpen = true }: { defaultOpen?: boolean } = {}) {
  const [open, setOpen] = useState(defaultOpen);
  const [turns, setTurns] = useState<Turn[]>([{ role: "assistant", content: WELCOME_TEXT }]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const asked = turns.some(turn => turn.role === "user");

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [turns, busy, open]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || busy) return;
    const next = [...turns, { role: "user" as const, content }];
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
      setTurns(current => [...current, { role: "assistant", content: reply }]);
    } catch {
      setTurns(current => [
        ...current,
        { role: "assistant", content: "לא הצלחתי לענות כרגע. אפשר לנסות שוב, או להתקשר ל-054-2444505." },
      ]);
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <div className="wc is-min">
        <button type="button" className="wc-launch" onClick={() => setOpen(true)} aria-label="פתיחת שיחה עם איציק" data-testid="welcome-chat-open">
          <ChatIcon />
          <span>איציק</span>
        </button>
      </div>
    );
  }

  return (
    <section className="wc is-open" role="dialog" aria-label="שיחה עם איציק" data-testid="welcome-chat">
      <header className="wc-head">
        <span className="wc-ava" aria-hidden="true">א</span>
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
        {turns.map((turn, index) => (
          <p key={`${turn.role}-${index}`} className={turn.role === "user" ? "wc-msg me" : "wc-msg"}>
            {turn.content}
          </p>
        ))}
        {busy ? <p className="wc-msg wc-wait">איציק כותבת…</p> : null}
        {!asked && !busy ? (
          <div className="wc-chips">
            {SUGGESTIONS.map(suggestion => (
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
