"use client";

import { TopicIconDisc } from "@/components/ui/topicIcon";
import { CUSTOM_IMAGE_ICONS } from "@/lib/customMessageIcons";
import { LUCIDE_ICONS } from "./lucideIcons";
import {
  ICON_BANK_COUNTS,
  ICON_BANK_TOPICS,
  getTopicHue,
} from "./iconBank";


export default function IconsPage() {
  const missing = ICON_BANK_TOPICS.flatMap(topic =>
    topic.icons.filter(name => !LUCIDE_ICONS[name]),
  );
  if (missing.length) {
    throw new Error(`Missing lucide icons: ${missing.join(", ")}`);
  }

  return (
    <div dir="rtl" className="w-full max-w-3xl mx-auto pb-8 text-foreground">
      <h1 className="text-2xl font-bold">בנק אייקונים</h1>
      <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
        כל האייקונים לבחירה, מסודרים לפי הנושאים שנמצאו בקישורים בתוך ההודעות.
        {` ${ICON_BANK_COUNTS.linkedTopics} נושאים עם קישור (${ICON_BANK_COUNTS.linkedIcons} אייקונים)`}
        {` ו-${ICON_BANK_COUNTS.noLinkTopics} קבוצות בלי קישור (${ICON_BANK_COUNTS.noLinkIcons} אייקונים). `}
        סה״כ {ICON_BANK_COUNTS.totalIcons} אייקונים, {ICON_BANK_COUNTS.iconsPerTopic} לכל נושא.
        כדי לבחור, אמרו נושא ומספר, למשל «קורסי בסיס 2» או «לינה פרטית 4».
      </p>

      <div className="mt-6 flex flex-col gap-4">
        <section
          id="custom-images"
          className="rounded-2xl border border-border bg-card p-3 sm:p-4"
        >
          <h2 className="text-base font-semibold">תמונות הודעה</h2>
          <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
            תמונות תלת־ממד שקופות שמופיעות על רקע הפסטל של כרטיס ההודעה. אפשר לבחור אותן בעריכת הודעה.
          </p>
          <div className="mt-3 grid grid-cols-3 sm:grid-cols-6 gap-2">
            {CUSTOM_IMAGE_ICONS.map(icon => (
              <div
                key={icon.code}
                className="flex flex-col items-center text-center min-w-0"
              >
                <TopicIconDisc
                  imageSrc={icon.src}
                  hue={icon.hue}
                  size={64}
                  iconSize={50}
                  className="sm:!w-14 sm:!h-14"
                  label={icon.pickLabel}
                />
                <div className="mt-1.5 text-xs font-semibold leading-tight px-0.5">
                  {icon.pickLabel}
                </div>
                <div
                  className="text-[10px] text-muted-foreground leading-tight"
                  dir="ltr"
                >
                  {icon.code}
                </div>
              </div>
            ))}
          </div>
        </section>
        {ICON_BANK_TOPICS.map(topic => (
          <section
            key={topic.name}
            id={topic.pickLabel}
            className="rounded-2xl border border-border bg-card p-3 sm:p-4"
          >
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <h2 className="text-base font-semibold">{topic.name}</h2>
              <span className="text-xs text-muted-foreground">
                {topic.templates} תבניות · {topic.titles} שמות
              </span>
            </div>
            {topic.noLink ? (
              <div className="mt-1 text-xs font-medium text-orange-700 dark:text-orange-400">
                אין קישור לנושא בגוף ההודעה
              </div>
            ) : null}
            {topic.note ? (
              <div className="mt-1 text-xs text-muted-foreground" dir="ltr">
                {topic.note}
              </div>
            ) : null}
            <div className="mt-3 grid grid-cols-3 sm:grid-cols-6 gap-2">
              {topic.icons.map((iconName, index) => {
                const number = index + 1;
                const pick = `${topic.pickLabel} ${number}`;
                return (
                  <div
                    key={`${topic.name}-${number}`}
                    className="flex flex-col items-center text-center min-w-0"
                  >
                    <TopicIconDisc
                      iconName={iconName}
                      hue={getTopicHue(topic)}
                      size={64}
                      iconSize={32}
                      className="sm:!w-14 sm:!h-14"
                      label={pick}
                    />
                    <div className="mt-1.5 text-xs font-semibold leading-tight px-0.5">
                      {pick}
                    </div>
                    <div
                      className="text-[10px] text-muted-foreground leading-tight"
                      dir="ltr"
                    >
                      {iconName}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
