"use client";

import { Copy, FolderInput, Pencil, Share2 } from "lucide-react";
import type { Message } from "@prisma/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export type MessageAction = "copy" | "forward" | "edit" | "to-folder";

export function MessageActionsSheet({
  message,
  onAction,
  onClose,
}: {
  message: Omit<Message, "createdAt"> | null;
  onAction: (action: MessageAction, message: Omit<Message, "createdAt">) => void;
  onClose: () => void;
}) {
  if (!message) return null;
  const go = (action: MessageAction) => {
    onAction(action, message);
    if (action !== "to-folder" && action !== "edit") onClose();
    else onClose();
  };
  const item =
    "flex w-full items-center gap-3 rounded-2xl bg-[#F8FAFC] px-4 py-3.5 text-right text-base font-extrabold text-[#0F172A] ring-1 ring-[#E2E8F0] transition active:scale-[0.99] hover:bg-[#FFF7ED]";
  return (
    <Dialog open={!!message} onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent
        dir="rtl"
        className="bottom-0 top-auto !left-3 !right-3 md:!right-[calc(5.5rem+0.25rem)] !w-auto max-w-md !translate-x-0 translate-y-0 gap-2 rounded-t-3xl rounded-b-none pb-8 pt-5 sm:bottom-auto sm:top-[50%] sm:translate-y-[-50%] sm:rounded-3xl lg:!left-1/2 lg:!right-auto lg:!w-[calc(100%-1.5rem)] lg:!translate-x-[-50%]"
        aria-describedby={undefined}
      >
        <DialogHeader>
          <DialogTitle className="truncate pr-8 text-right text-lg font-black text-[#0F172A]">
            {message.title || "הודעה"}
          </DialogTitle>
        </DialogHeader>
        <div className="mt-1 flex flex-col gap-2">
          <button type="button" data-testid="action-copy" className={item} onClick={() => go("copy")}>
            <Copy className="h-5 w-5 shrink-0 text-[#C2410C]" /> העתקה
          </button>
          <button type="button" data-testid="action-forward" className={item} onClick={() => go("forward")}>
            <Share2 className="h-5 w-5 shrink-0 text-[#C2410C]" /> העברה
          </button>
          <button type="button" data-testid="action-to-folder" className={item} onClick={() => go("to-folder")}>
            <FolderInput className="h-5 w-5 shrink-0 text-[#C2410C]" /> העתקה לתיקייה
          </button>
          <button type="button" data-testid="action-edit" className={item} onClick={() => go("edit")}>
            <Pencil className="h-5 w-5 shrink-0 text-[#C2410C]" /> עריכה
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
