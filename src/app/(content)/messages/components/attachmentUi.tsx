"use client";

import { formatAttachmentSize } from "@/app/(content)/messages/components/attachmentClient";
import type { MessageAttachmentPublic } from "@/lib/messageAttachments/types";

export function PdfChip({
  attachment,
  onRemove,
}: {
  attachment: Pick<MessageAttachmentPublic, "name" | "size" | "url">;
  onRemove?: () => void;
}) {
  return (
    <div className="flex min-w-0 items-center gap-2 rounded-2xl border border-[#f0d0d0] bg-[#fff7f7] px-3 py-2">
      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#e11d2e] text-[10px] font-black tracking-wide text-white">
        PDF
      </span>
      <a
        href={attachment.url}
        target="_blank"
        rel="noreferrer"
        className="min-w-0 flex-1 truncate text-sm font-semibold text-[#0b4f5e]"
      >
        {attachment.name}
      </a>
      <span className="shrink-0 text-xs text-[#5b7c84]">{formatAttachmentSize(attachment.size)}</span>
      {onRemove ? (
        <button
          type="button"
          aria-label="הסרת PDF"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#0b4f5e] hover:bg-[#e3f5f4]"
          onClick={onRemove}
        >
          ✕
        </button>
      ) : null}
    </div>
  );
}

export function ImageThumb({
  attachment,
  onRemove,
}: {
  attachment: Pick<MessageAttachmentPublic, "name" | "url">;
  onRemove?: () => void;
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#cbeae8] bg-white">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={attachment.url} alt={attachment.name} className="h-20 w-full object-cover" />
      {onRemove ? (
        <button
          type="button"
          aria-label={`הסרת ${attachment.name}`}
          className="absolute left-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-xs text-[#0b4f5e] shadow-sm"
          onClick={onRemove}
        >
          ✕
        </button>
      ) : null}
    </div>
  );
}

export function AttachmentBadges({
  attachments,
}: {
  attachments?: MessageAttachmentPublic[];
}) {
  const list = attachments ?? [];
  const hasPdf = list.some(a => a.kind === "pdf");
  const imageCount = list.filter(a => a.kind === "image").length;
  if (!hasPdf && !imageCount) return null;
  return (
    <span className="pointer-events-none absolute right-1 top-1 z-10 flex items-center gap-0.5">
      {hasPdf ? (
        <span className="rounded-md bg-[#e11d2e] px-1 py-0.5 text-[9px] font-black leading-none text-white shadow-sm">
          PDF
        </span>
      ) : null}
      {imageCount ? (
        <span className="rounded-md bg-white/95 px-1 py-0.5 text-[9px] font-black leading-none text-[#0b4f5e] shadow-sm ring-1 ring-[#cbeae8]">
          📷 {imageCount}
        </span>
      ) : null}
    </span>
  );
}

export const aquaButtonClass =
  "inline-flex items-center justify-center rounded-2xl border border-[#cbeae8] bg-[#e3f5f4] px-3 py-2 text-sm font-extrabold text-[#0b4f5e] transition hover:bg-[#cbeae8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b4f5e] disabled:opacity-60";
