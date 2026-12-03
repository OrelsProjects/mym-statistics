export const DIARY_TYPES = ["dive", "jeep", "meeting", "reminder"] as const;
export type DiaryType = (typeof DIARY_TYPES)[number];

export const TYPE_LABEL: Record<DiaryType, string> = { dive: "צלילה", jeep: "ג׳יפים", meeting: "פגישה", reminder: "תזכורת" };
/** Deep Desert palette (matches mockup B): sea teal, jeep orange, meeting purple, reminder amber. */
export const TYPE_COLOR: Record<DiaryType, { from: string; to: string; solid: string }> = {
  dive: { from: "#0ea5c7", to: "#2fe0c0", solid: "#0ea5c7" },
  jeep: { from: "#ff7a1a", to: "#ff4d6d", solid: "#ff7a1a" },
  meeting: { from: "#7b5cff", to: "#c84bff", solid: "#7b5cff" },
  reminder: { from: "#ffb703", to: "#fb8500", solid: "#ffb703" },
};
export const isDiaryType = (v: unknown): v is DiaryType => typeof v === "string" && (DIARY_TYPES as readonly string[]).includes(v);

/** What the API returns and accepts (reminder as Jerusalem local date + time). */
export interface DiaryItemDto {
  id: string;
  title: string;
  date: string;
  time: string | null;
  type: DiaryType;
  done: boolean;
  notes: string | null;
  remindDate: string | null;
  remindTime: string | null;
  source: string | null;
}

/** Result of the rule-based Moran parser. */
export interface DiaryDraft {
  title: string;
  date: string;
  time: string | null;
  type: DiaryType;
  remindDate: string | null;
  remindTime: string | null;
  /** short Hebrew remarks for the confirmation card (guesses and defaults) */
  notes: string[];
}
