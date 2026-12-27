"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";
import { toast } from "react-toastify";

/** Icon-only share of the current public Russian URL. No caption beside the button. */
export function ShareCurrent({ label = "Поделиться страницей" }: { label?: string }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = window.location.href.split("#")[0];
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ url });
        return;
      }
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Ссылка скопирована");
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      window.prompt("Скопируйте эту ссылку", url);
    }
  };
  return (
    <button
      type="button"
      onClick={share}
      aria-label={label}
      data-testid="deepsiam-share"
      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#7ecfcb] bg-[#9ee0df] text-[#16424b] shadow-[0_6px_16px_rgba(80,170,170,0.28)]"
    >
      {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
    </button>
  );
}
