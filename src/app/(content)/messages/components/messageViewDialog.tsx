"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ImageThumb, PdfChip } from "@/app/(content)/messages/components/attachmentUi";
import { attachmentShareSummary } from "@/app/(content)/messages/components/messageShare";
import type { MessageNoCreatedAt } from "@/models/message";

export function MessageViewDialog({
  message,
  sending,
  onSend,
  onCopy,
  onClose,
}: {
  message: MessageNoCreatedAt | null;
  sending?: boolean;
  onSend: (message: MessageNoCreatedAt) => void;
  onCopy: (message: MessageNoCreatedAt) => void;
  onClose: () => void;
}) {
  if (!message) return null;
  const attachments = message.attachments ?? [];
  const pdfs = attachments.filter(a => a.kind === "pdf");
  const images = attachments.filter(a => a.kind === "image");
  const summary = attachmentShareSummary(attachments);

  return (
    <Dialog open={!!message} onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent
        dir="rtl"
        className="max-h-[90dvh] overflow-y-auto sm:max-w-lg"
        aria-describedby={undefined}
      >
        <DialogHeader>
          <DialogTitle className="pr-8 text-right text-lg font-black text-[#0F172A]">
            {message.title || "הודעה"}
          </DialogTitle>
        </DialogHeader>
        <p className="whitespace-pre-wrap text-sm leading-6 text-[#334155]">{message.body}</p>
        {pdfs.length || images.length ? (
          <div className="flex flex-col gap-2">
            {pdfs.map(pdf => (
              <PdfChip key={pdf.id} attachment={pdf} />
            ))}
            {images.length ? (
              <div className="grid grid-cols-3 gap-2">
                {images.map(image => (
                  <ImageThumb key={image.id} attachment={image} />
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
        <button
          type="button"
          className="rounded-2xl border border-[#cbeae8] bg-[#e3f5f4] px-3 py-2 text-sm font-extrabold text-[#0b4f5e]"
          onClick={() => onCopy(message)}
        >
          העתקה
        </button>
        <button
          type="button"
          data-testid="send-whatsapp"
          disabled={sending}
          className="flex flex-col items-center justify-center rounded-2xl bg-[#25D366] px-4 py-3 text-white shadow-sm disabled:opacity-70"
          onClick={() => onSend(message)}
        >
          <span className="text-base font-black">שליחה בוואטסאפ</span>
          {attachments.length ? (
            <span className="mt-0.5 text-xs font-semibold text-white/90">{summary}</span>
          ) : null}
        </button>
      </DialogContent>
    </Dialog>
  );
}
