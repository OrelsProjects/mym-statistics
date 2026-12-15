import LongPressDiv from "@/components/ui/longPressDiv";
import { TopicIconDisc } from "@/components/ui/topicIcon";
import {
  getTilePastel,
  resolveIconSelectionOrDefault,
} from "@/app/(content)/icons/iconBank";
import { messageIconValue } from "@/lib/messageIconCode";
import { cn } from "@/lib/utils";
import { Message } from "@prisma/client";
import { MoreHorizontal } from "lucide-react";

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
  message: Omit<Message, "createdAt">;
  index?: number;
  onLongPress?: (message: Omit<Message, "createdAt">) => void;
  onClick?: (message: Omit<Message, "createdAt">) => void;
  onDoubleClick?: (message: Omit<Message, "createdAt">) => void;
  onOpenActions?: (message: Omit<Message, "createdAt">) => void;
}) => {
  const selected = resolveIconSelectionOrDefault(messageIconValue(message));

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
      <TopicIconDisc
        iconName={selected.iconName}
        hue={getTilePastel(index)}
        fill
        shape="squircle"
        caption={message.title}
        label={message.title}
      />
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
