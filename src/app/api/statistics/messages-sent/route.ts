import { NextRequest, NextResponse } from "next/server";
import prisma from "@/app/api/_db/db";
import loggerServer from "@/loggerServer";
import { requireStaff } from "@/app/api/_utils/requireStaff";
import { MessagesSentStatisticsResponse } from "@/lib/utils/statisticsUtils";
import {
  jerusalemDateKey,
  jerusalemDayRange,
  previousJerusalemPeriod,
} from "@/lib/utils/jerusalemRange";
import { addDays, isDateStr } from "@/lib/diary/tz";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const NO_STORE = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
  Pragma: "no-cache",
};

function eachDayInclusive(from: string, to: string): string[] {
  const days: string[] = [];
  let cursor = from;
  while (cursor <= to) {
    days.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return days;
}

export async function GET(
  req: NextRequest,
): Promise<NextResponse<MessagesSentStatisticsResponse | { error: string } | unknown>> {
  const auth = await requireStaff();
  if (!auth.ok) {
    return auth.response;
  }
  try {
    const from = req.nextUrl.searchParams.get("from");
    const to = req.nextUrl.searchParams.get("to");

    if (!from || !to) {
      return NextResponse.json(
        { error: "Missing parameters" },
        { status: 400, headers: NO_STORE },
      );
    }

    if (!isDateStr(from) || !isDateStr(to)) {
      return NextResponse.json({ error: "Invalid date" }, { status: 400, headers: NO_STORE });
    }

    const range = jerusalemDayRange(from, to);
    const previous = previousJerusalemPeriod(from, to);
    if (!range || !previous) {
      return NextResponse.json({ error: "Invalid date" }, { status: 400, headers: NO_STORE });
    }
    const { fromDate, toDate } = range;
    const prevRange = jerusalemDayRange(previous.prevFrom, previous.prevTo);
    if (!prevRange) {
      return NextResponse.json({ error: "Invalid date" }, { status: 400, headers: NO_STORE });
    }

    const userFilter = {
      message: {
        userId: auth.userId,
      },
    };

    const [group, sentTimes, previousByTemplate] = await Promise.all([
      prisma.messageSent.groupBy({
        by: ["messageId"],
        where: {
          sentAt: {
            gte: fromDate,
            lte: toDate,
          },
          ...userFilter,
        },
        _count: {
          messageId: true,
        },
        orderBy: {
          _count: {
            messageId: "desc",
          },
        },
      }),
      prisma.messageSent.findMany({
        where: {
          sentAt: {
            gte: fromDate,
            lte: toDate,
          },
          ...userFilter,
        },
        select: {
          sentAt: true,
          messageId: true,
        },
      }),
      prisma.messageSent.groupBy({
        by: ["messageId"],
        where: {
          sentAt: {
            gte: prevRange.fromDate,
            lte: prevRange.toDate,
          },
          ...userFilter,
        },
        _count: {
          messageId: true,
        },
      }),
    ]);

    const messages = await prisma.message.findMany({
      where: {
        id: {
          in: group.map(stat => stat.messageId),
        },
      },
      select: {
        id: true,
        title: true,
      },
    });

    const days = eachDayInclusive(from, to);
    const countsByDay = new Map<string, number>();
    const countsByTemplateDay = new Map<string, Map<string, number>>();
    for (const row of sentTimes) {
      if (!row.sentAt) continue;
      const key = jerusalemDateKey(row.sentAt);
      countsByDay.set(key, (countsByDay.get(key) || 0) + 1);
      let perDay = countsByTemplateDay.get(row.messageId);
      if (!perDay) {
        perDay = new Map<string, number>();
        countsByTemplateDay.set(row.messageId, perDay);
      }
      perDay.set(key, (perDay.get(key) || 0) + 1);
    }
    const previousCountById = new Map(
      previousByTemplate.map(stat => [stat.messageId, stat._count.messageId]),
    );
    const daily = days.map(date => ({
      date,
      count: countsByDay.get(date) || 0,
    }));
    const templates = group.map(stat => {
      const message = messages.find(msg => msg.id === stat.messageId);
      const perDay = countsByTemplateDay.get(stat.messageId);
      return {
        title: message?.title || "",
        count: String(stat._count.messageId),
        daily: days.map(date => perDay?.get(date) || 0),
        previousCount: previousCountById.get(stat.messageId) || 0,
      };
    });
    const currentTotal = templates.reduce(
      (sum, row) => sum + Number(row.count),
      0,
    );
    const previousTotal = previousByTemplate.reduce(
      (sum, stat) => sum + stat._count.messageId,
      0,
    );

    const body: MessagesSentStatisticsResponse = {
      templates,
      daily,
      currentTotal,
      previous: {
        from: previous.prevFrom,
        to: previous.prevTo,
        total: previousTotal,
      },
    };

    return NextResponse.json(body, { status: 200, headers: NO_STORE });
  } catch (error) {
    loggerServer.error(
      "Error in GET /api/statistics/messages-sent",
      auth.userId,
      { data: { error } },
    );
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500, headers: NO_STORE },
    );
  }
}
