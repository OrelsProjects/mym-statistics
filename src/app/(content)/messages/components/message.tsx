import LongPressDiv from "@/components/ui/longPressDiv";
import { TopicIconDisc } from "@/components/ui/topicIcon";
import { resolveIconSelection } from "@/app/(content)/icons/iconBank";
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

  return (
    <LongPressDiv
      className={cn(
        "h-full w-full flex aspect-square flex-col justify-center items-center rounded-full overflow-hidden shadow-sm dark:bg-muted p-1 md:p-2 hover:cursor-pointer transition-all duration-300",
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
          size={40}
          iconSize={20}
          className="md:w-11 md:h-11"
          label={selected.topic.pickLabel}
        />
      ) : (
        <p className="text-[2em] leading-none 4k:text-4xl">
          {message.shortTitle}
        </p>
      )}
      <h3 className="line-clamp-2 md:line-clamp-1 text-center leading-tight px-0.5 4k:text-4xl">
        {message.title}
      </h3>
    </LongPressDiv>
  );
};
