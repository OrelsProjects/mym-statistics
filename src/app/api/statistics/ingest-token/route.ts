import { NextResponse } from "next/server";
import { handleStatisticsIngestToken } from "./handleIngestToken";

export const dynamic = "force-dynamic";

export async function POST(): Promise<NextResponse> {
  return handleStatisticsIngestToken();
}
