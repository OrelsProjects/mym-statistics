import LongPressDiv from "@/components/ui/longPressDiv";
import { TopicIconDisc } from "@/components/ui/topicIcon";
import {
  getTileLabel,
  resolveIconSelection,
} from "@/app/(content)/icons/iconBank";
import { cn } from "@/lib/utils";
import { Message } from "@prisma/client";

export const MessageComponent = ({
  className,
  message,
  onClick,
  onLongPress,
}: {
  className?: string;
  message: Omit<Message, "createdAt">;
  onLongPress?: (message: Omit<Message, "createdAt">) => void;
  onClick?: (message: Omit<Message, "createdAt">) => void;
}) => {
  const selected = resolveIconSelection(message.shortTitle);
  const topicLabel = selected ? getTileLabel(selected.topic) : null;

  return (
    <LongPressDiv
      className={cn(
        "h-full w-full flex flex-col justify-start items-center hover:cursor-pointer transition-all duration-300",
        className,
      )}
      onClick={() => onClick && onClick(message)}
      onLongPress={() => {
        onLongPress && onLongPress(message);
      }}
    >
      {selected ? (
        <TopicIconDisc
          iconName={selected.iconName}
          hue={selected.hue}
          fill
          caption={topicLabel || undefined}
          label={topicLabel || selected.topic.pickLabel}
        />
      ) : (
        <div className="w-full aspect-square rounded-full flex items-center justify-center shadow-sm dark:bg-muted">
          <p className="text-[2em] leading-none 4k:text-4xl">
            {message.shortTitle}
          </p>
        </div>
      )}
      <h3 className="mt-1 line-clamp-2 md:line-clamp-1 text-center leading-tight px-0.5 4k:text-4xl">
        {message.title}
      </h3>
    </LongPressDiv>
  );
};
