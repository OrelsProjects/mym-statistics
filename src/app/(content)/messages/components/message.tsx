import LongPressDiv from "@/components/ui/longPressDiv";
import { MessageIconDisc } from "@/components/ui/messageIconDisc";
import { messageIconValue } from "@/lib/messageIconCode";
import { cn } from "@/lib/utils";
import { MoreHorizontal } from "lucide-react";
import { AttachmentBadges } from "@/app/(content)/messages/components/attachmentUi";
import type { MessageNoCreatedAt } from "@/models/message";

export const MessageComponent = ({
  className,
  message,
  index = 0,
  onClick,
  onLongPress,
  onDoubleClick,
  onOpenActions,
}: {
  className?: string;
  message: MessageNoCreatedAt;
  index?: number;
  onLongPress?: (message: MessageNoCreatedAt) => void;
  onClick?: (message: MessageNoCreatedAt) => void;
  onDoubleClick?: (message: MessageNoCreatedAt) => void;
  onOpenActions?: (message: MessageNoCreatedAt) => void;
}) => {
  return (
    <LongPressDiv
      className={cn(
        "h-full w-full min-w-0 flex flex-col justify-start items-center hover:cursor-pointer transition-all duration-300",
        className,
      )}
      onClick={() => onClick && onClick(message)}
      onDoubleClick={() => onDoubleClick && onDoubleClick(message)}
      onLongPress={() => {
        onLongPress && onLongPress(message);
      }}
    >
      <span className="relative block w-full">
        <MessageIconDisc
          title={message.title}
          iconCode={messageIconValue(message)}
          shortTitle={message.shortTitle}
          index={index}
          fill
          shape="squircle"
          caption={message.title}
          label={message.title}
          useTilePastel
        />
        <AttachmentBadges attachments={message.attachments} />
      </span>
      {onOpenActions && (
        <button
          type="button"
          data-testid="message-actions"
          aria-label="פעולות על ההודעה"
          className="-mt-1 mb-1 flex h-7 w-7 items-center justify-center rounded-full bg-white/80 text-[#334155] shadow-sm ring-1 ring-black/10"
          onPointerDown={e => e.stopPropagation()}
          onClick={e => {
            e.stopPropagation();
            onOpenActions(message);
          }}
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
      )}
    </LongPressDiv>
  );
};
