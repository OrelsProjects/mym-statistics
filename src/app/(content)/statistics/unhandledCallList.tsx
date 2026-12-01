"use client";

import { useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  UnhandledCall,
  groupUnhandledCalls,
  toTelHref,
  toWhatsAppHref,
} from "@/lib/utils/unhandledCalls";
import { format } from "date-fns";

function formatCallTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return format(date, "dd/MM/yyyy HH:mm");
}

function callKindLabel(type: string): string {
  return type === "MISSED" ? "לא נענתה" : "נכנסת שלא נענתה";
}

export function UnhandledCallList({
  calls,
  onMarkHandled,
}: {
  calls: UnhandledCall[];
  onMarkHandled: (ids: string[]) => Promise<void>;
}) {
  const markingIds = useRef(new Set<string>());

  const mark = (ids: string[]) => {
    const fresh = ids.filter(id => !markingIds.current.has(id));
    if (fresh.length === 0) return;
    fresh.forEach(id => markingIds.current.add(id));
    void onMarkHandled(fresh).finally(() => {
      fresh.forEach(id => markingIds.current.delete(id));
    });
  };

  const groups = groupUnhandledCalls(calls);

  return (
    <div className="w-full mt-6 flex flex-col gap-3" dir="rtl">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-lg 4k:text-4xl font-bold">שיחות שלא טופלו</h3>
          <p className="text-sm 4k:text-2xl text-muted-foreground">
            שיחה נכנסת או שלא נענתה, בלי הודעה שנשלחה ובלי חזרה לאותו מספר אחר
            כך. לחיצה על התקשר או וואטסאפ מסמנת את המספר כטופל.
          </p>
        </div>
        {calls.length > 0 && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="shrink-0"
            onClick={() => mark(calls.map(call => call.id))}
          >
            סמן הכל כטופל
          </Button>
        )}
      </div>
      {calls.length === 0 ? (
        <p className="text-muted-foreground">אין שיחות שלא טופלו בתקופה הזו</p>
      ) : (
        <ul className="flex flex-col divide-y rounded-md border max-h-96 overflow-y-auto">
          {groups.map(group => {
            const call = group.latest;
            const title = call.contactName?.trim() || call.number;
            return (
              <li
                key={group.key}
                className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex min-w-0 items-center gap-2">
                    <p className="font-medium truncate">
                      <bdi>{title}</bdi>
                    </p>
                    {group.count > 1 && (
                      <span className="inline-block shrink-0 whitespace-nowrap rounded-full bg-orange-100 px-2 py-0.5 text-xs font-semibold text-orange-800">
                        {group.count} שיחות
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground" dir="ltr">
                    {call.number} · {formatCallTime(call.startDate)} ·{" "}
                    {callKindLabel(call.type)}
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button variant="outline" size="sm" asChild>
                    <a href={toTelHref(call.number)} onClick={() => mark(group.ids)}>
                      התקשר
                    </a>
                  </Button>
                  <Button variant="outline" size="sm" asChild>
                    <a
                      href={toWhatsAppHref(call.number)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => mark(group.ids)}
                    >
                      וואטסאפ
                    </a>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => mark(group.ids)}
                  >
                    סמן כטופל
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
