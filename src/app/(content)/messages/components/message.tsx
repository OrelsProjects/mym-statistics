import LongPressDiv from "@/components/ui/longPressDiv";
import { TopicIconDisc } from "@/components/ui/topicIcon";
import {
  getTilePastel,
  resolveIconSelectionOrDefault,
} from "@/app/(content)/icons/iconBank";
import { cn } from "@/lib/utils";
import { Message } from "@prisma/client";

export const MessageComponent = ({
  className,
  message,
  index = 0,
  onClick,
  onLongPress,
}: {
  className?: string;
  message: Omit<Message, "createdAt">;
  index?: number;
  onLongPress?: (message: Omit<Message, "createdAt">) => void;
  onClick?: (message: Omit<Message, "createdAt">) => void;
}) => {
  const selected = resolveIconSelectionOrDefault(message.shortTitle);

  return (
    <LongPressDiv
      className={cn(
        "h-full w-full min-w-0 flex flex-col justify-start items-center hover:cursor-pointer transition-all duration-300",
        className,
      )}
      onClick={() => onClick && onClick(message)}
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
    </LongPressDiv>
  );
};
