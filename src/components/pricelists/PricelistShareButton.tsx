"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";
import { toast } from "react-toastify";
import { cn } from "@/lib/utils";
import {
  pricelistSharePayload,
  shareAriaLabel,
  shareOrCopyUrl,
  type PricelistShareTarget,
} from "@/lib/pricelistShare";

const AQUA =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-full border border-[#cbeae8] bg-[#e3f5f4] px-3 text-sm font-extrabold text-[#0b4f5e] transition active:scale-95";

export function PricelistShareButton({
  target,
  className,
  compact = false,
}: {
  target: Pick<PricelistShareTarget, "name" | "path">;
  className?: string;
  compact?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const label = shareAriaLabel(target.name);

  const onShare = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const result = await shareOrCopyUrl(pricelistSharePayload(target));
    if (result === "copied") {
      setCopied(true);
      toast.success("הקישור הועתק", { rtl: true });
      window.setTimeout(() => setCopied(false), 2200);
    } else if (result === "failed") {
      window.prompt("העתק את הקישור", pricelistSharePayload(target).url);
    }
  };

  return (
    <button
      type="button"
      onClick={onShare}
      onPointerDown={e => e.stopPropagation()}
      aria-label={label}
      title={label}
      data-testid={`pricelist-share-${target.name}`}
      className={cn(AQUA, compact && "h-11 w-11 px-0", className)}
    >
      {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
      {compact ? null : copied ? "הקישור הועתק" : "שיתוף"}
    </button>
  );
}
