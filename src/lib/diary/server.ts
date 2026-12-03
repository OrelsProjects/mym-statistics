import type { DiaryItem } from "@prisma/client";
import { DIARY_TYPES, isDiaryType, type DiaryItemDto, type DiaryType } from "./types";
import { isDateStr, isTimeStr, jerusalemInstant, jerusalemParts } from "./tz";

export const toDto = (r: DiaryItem): DiaryItemDto => {
  const rem = r.remindAt ? jerusalemParts(r.remindAt) : null;
  return {
    id: r.id,
    title: r.title,
    date: r.date,
    time: r.time,
    type: isDiaryType(r.type) ? r.type : "reminder",
    done: r.done,
    notes: r.notes,
    remindDate: rem?.date ?? null,
    remindTime: rem?.time ?? null,
    source: r.source,
  };
};

export interface DiaryInput {
  title: string;
  date: string;
  time: string | null;
  type: DiaryType;
  notes: string | null;
  remindAt: Date | null;
  done?: boolean;
  source?: string | null;
}

const str = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);

/** Validate a request body (create, or a full edit). Returns an error code or the clean input. */
export function parseInput(b: Record<string, unknown> | null): { ok: true; value: DiaryInput } | { ok: false; error: string } {
  if (!b) return { ok: false, error: "bad request" };
  const title = str(b.title, 160);
  if (!title) return { ok: false, error: "title" };
  if (!isDateStr(b.date)) return { ok: false, error: "date" };
  const time = b.time === null || b.time === undefined || b.time === "" ? null : b.time;
  if (time !== null && !isTimeStr(time)) return { ok: false, error: "time" };
  const type = b.type === undefined ? "reminder" : b.type;
  if (!isDiaryType(type)) return { ok: false, error: "type" };
  let remindAt: Date | null = null;
  const hasRemind = b.remindDate !== null && b.remindDate !== undefined && b.remindDate !== "";
  if (hasRemind) {
    if (!isDateStr(b.remindDate)) return { ok: false, error: "remind" };
    const rt = b.remindTime === null || b.remindTime === undefined || b.remindTime === "" ? "09:00" : b.remindTime;
    if (!isTimeStr(rt)) return { ok: false, error: "remind" };
    remindAt = jerusalemInstant(b.remindDate as string, rt as string);
  }
  return {
    ok: true,
    value: {
      title,
      date: b.date as string,
      time: time as string | null,
      type,
      notes: str(b.notes, 1000),
      remindAt,
      done: typeof b.done === "boolean" ? b.done : undefined,
      source: b.source === "moran" ? "moran" : "form",
    },
  };
}

export const TYPES = DIARY_TYPES;
