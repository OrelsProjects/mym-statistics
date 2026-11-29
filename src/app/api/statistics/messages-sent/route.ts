import { NextRequest, NextResponse } from "next/server";
import prisma from "@/app/api/_db/db";
import loggerServer from "@/loggerServer";
import moment from "moment";
import { requireUser } from "@/app/api/_utils/requireUser";
import { MessagesSentStatisticsResponse } from "@/lib/utils/statisticsUtils";

function eachDayInclusive(from: moment.Moment, to: moment.Moment): string[] {
  const days: string[] = [];
  const cursor = from.clone().startOf("day");
  const end = to.clone().startOf("day");
  while (cursor.isSameOrBefore(end, "day")) {
    days.push(cursor.format("YYYY-MM-DD"));
    cursor.add(1, "day");
  }
  return days;
}

function previousPeriod(from: moment.Moment, to: moment.Moment) {
  const start = from.clone().startOf("day");
  const end = to.clone().startOf("day");
  const days = end.diff(start, "days") + 1;
  const prevTo = start.clone().subtract(1, "day");
  const prevFrom = prevTo.clone().subtract(days - 1, "days");
  return { prevFrom, prevTo };
}

export async function GET(
  req: NextRequest,
): Promise<NextResponse<MessagesSentStatisticsResponse | { error: string } | unknown>> {
  const auth = await requireUser();
  if (!auth.ok) {
    return auth.response;
  }
  try {
    const from = req.nextUrl.searchParams.get("from");
    const to = req.nextUrl.searchParams.get("to");

    if (!from || !to) {
      return NextResponse.json(
        { error: "Missing parameters" },
        { status: 400 },
      );
    }

    const fromMoment = moment(from);
    const toMoment = moment(to);
    if (!fromMoment.isValid() || !toMoment.isValid()) {
      return NextResponse.json({ error: "Invalid date" }, { status: 400 });
    }

    const fromDate = fromMoment.clone().startOf("day").toDate();
    const toDate = toMoment.clone().endOf("day").toDate();
    const { prevFrom, prevTo } = previousPeriod(fromMoment, toMoment);
    const prevFromDate = prevFrom.clone().startOf("day").toDate();
    const prevToDate = prevTo.clone().endOf("day").toDate();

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
            gte: prevFromDate,
            lte: prevToDate,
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

    const days = eachDayInclusive(fromMoment, toMoment);
    const countsByDay = new Map<string, number>();
    const countsByTemplateDay = new Map<string, Map<string, number>>();
    for (const row of sentTimes) {
      if (!row.sentAt) continue;
      const key = moment(row.sentAt).format("YYYY-MM-DD");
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
        from: prevFrom.format("YYYY-MM-DD"),
        to: prevTo.format("YYYY-MM-DD"),
        total: previousTotal,
      },
    };

    return NextResponse.json(body, { status: 200 });
  } catch (error) {
    loggerServer.error(
      "Error in GET /api/statistics/messages-sent",
      auth.userId,
      { data: { error } },
    );
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest): Promise<any> {}
