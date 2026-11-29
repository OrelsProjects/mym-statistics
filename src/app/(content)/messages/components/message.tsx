import LongPressDiv from "@/components/ui/longPressDiv";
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
}) => (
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
    <p className="text-[2em] leading-none 4k:text-4xl">{message.shortTitle}</p>
    <h3 className="line-clamp-2 md:line-clamp-1 text-center leading-tight px-0.5 4k:text-4xl">{message.title}</h3>
  </LongPressDiv>
);

