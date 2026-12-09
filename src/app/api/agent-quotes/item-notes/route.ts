import { NextResponse } from "next/server";
import { listItemNotes } from "../itemNoteStore";
import { actorOr401, NO_STORE } from "../store";

export const dynamic = "force-dynamic";

/** Last saved הערות פריט for each catalog item. Shared by staff and agent-code sessions. */
export async function GET() {
  const actor = await actorOr401();
  if (!actor) return NextResponse.json({ error: "login" }, { status: 401, headers: NO_STORE });
  const notes = await listItemNotes();
  return NextResponse.json({ notes }, { headers: NO_STORE });
}
