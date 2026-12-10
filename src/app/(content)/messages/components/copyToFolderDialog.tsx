"use client";

import { useMemo, useState } from "react";
import type { Folder, Message } from "@prisma/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function CopyToFolderDialog({
  message,
  folders,
  sourceFolderId,
  busy,
  onCopy,
  onClose,
}: {
  message: Omit<Message, "createdAt"> | null;
  folders: Omit<Folder, "createdAt">[];
  sourceFolderId?: string | null;
  busy?: boolean;
  onCopy: (folderId: string) => void;
  onClose: () => void;
}) {
  const dest = useMemo(
    () => [...folders].filter(f => f.id !== sourceFolderId && f.isActive !== false).sort((a, b) => a.position - b.position),
    [folders, sourceFolderId],
  );
  const [picked, setPicked] = useState<string | null>(null);
  if (!message) return null;
  return (
    <Dialog open={!!message} onOpenChange={open => { if (!open && !busy) onClose(); }}>
      <DialogContent
        dir="rtl"
        closeOnOutsideClick={!busy}
        className="bottom-0 top-auto !left-3 !right-3 md:!right-[calc(5.5rem+0.25rem)] !w-auto max-w-md !translate-x-0 translate-y-0 gap-2 rounded-t-3xl rounded-b-none pb-8 pt-5 sm:bottom-auto sm:top-[50%] sm:translate-y-[-50%] sm:rounded-3xl lg:!left-1/2 lg:!right-auto lg:!w-[calc(100%-1.5rem)] lg:!translate-x-[-50%]"
        aria-describedby={undefined}
      >
        <DialogHeader>
          <DialogTitle className="pr-8 text-right text-lg font-black text-[#0F172A]">
            להעתיק לתיקייה
          </DialogTitle>
        </DialogHeader>
        <p className="text-sm font-semibold text-[#64748B]">
          ההודעה «{message.title}» תישאר בתיקייה הנוכחית ותופיע גם בתיקייה שתבחרו.
        </p>
        <div className="mt-1 flex max-h-72 flex-col gap-1.5 overflow-y-auto" data-testid="folder-picker">
          {dest.length === 0 && (
            <p className="px-1 text-sm font-bold text-[#64748B]">אין תיקייה אחרת להעתיק אליה.</p>
          )}
          {dest.map(f => (
            <button
              key={f.id}
              type="button"
              disabled={busy}
              onClick={() => { setPicked(f.id); onCopy(f.id); }}
              className={`rounded-2xl px-4 py-3 text-right text-base font-extrabold ring-1 transition active:scale-[0.99] disabled:opacity-60 ${picked === f.id ? "bg-[#FFF7ED] text-[#C2410C] ring-[#FED7AA]" : "bg-[#F8FAFC] text-[#0F172A] ring-[#E2E8F0]"}`}
            >
              {f.title}
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
