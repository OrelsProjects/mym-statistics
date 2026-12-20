import { NextRequest, NextResponse } from "next/server";
import { handleStatisticsIngest } from "./handleIngest";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest): Promise<NextResponse> {
  return handleStatisticsIngest(req);
}
