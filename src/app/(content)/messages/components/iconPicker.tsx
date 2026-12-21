"use client";

import {
  ICON_BANK_TOPICS,
  encodeIconId,
  getTopicHue,
  getTopicSlug,
} from "@/app/(content)/icons/iconBank";
import { TopicIconDisc } from "@/components/ui/topicIcon";
import { CUSTOM_IMAGE_ICONS } from "@/lib/customMessageIcons";

export function IconPicker({
  onSelect,
  onClose,
}: {
  onSelect: (iconId: string) => void;
  onClose: () => void;
}) {
  return (
    <div
      className="absolute inset-0 z-10 flex flex-col bg-background"
      dir="rtl"
      role="dialog"
      aria-label="בחירת אייקון"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border px-3 py-2 shrink-0">
        <div className="font-semibold text-base">בחירת אייקון</div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md border border-border px-3 py-1 text-sm hover:bg-muted"
        >
          סגור
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-4">
        <section>
          <h2 className="text-sm font-semibold mb-2">אייקונים מותאמים</h2>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {CUSTOM_IMAGE_ICONS.map(icon => (
              <button
                key={icon.code}
                type="button"
                className="flex flex-col items-center text-center min-w-0 rounded-xl p-1.5 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onClick={() => onSelect(icon.code)}
                aria-label={icon.pickLabel}
              >
                <TopicIconDisc
                  imageSrc={icon.src}
                  hue={icon.hue}
                  size={56}
                  iconSize={46}
                  label={icon.pickLabel}
                />
                <span className="mt-1 text-[11px] font-semibold leading-tight">
                  {icon.pickLabel}
                </span>
              </button>
            ))}
          </div>
        </section>
        {ICON_BANK_TOPICS.map(topic => {
          const slug = getTopicSlug(topic);
          const hue = getTopicHue(topic);
          return (
            <section key={topic.name}>
              <h2 className="text-sm font-semibold mb-2">{topic.name}</h2>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {topic.icons.map((iconName, index) => {
                  const number = index + 1;
                  const pick = `${topic.pickLabel} ${number}`;
                  return (
                    <button
                      key={`${slug}-${iconName}`}
                      type="button"
                      className="flex flex-col items-center text-center min-w-0 rounded-xl p-1.5 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      onClick={() => onSelect(encodeIconId(slug, iconName))}
                      aria-label={pick}
                    >
                      <TopicIconDisc
                        iconName={iconName}
                        hue={hue}
                        size={56}
                        iconSize={28}
                        label={pick}
                      />
                      <span className="mt-1 text-[11px] font-semibold leading-tight">
                        {number}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
