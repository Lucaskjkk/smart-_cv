import { NextResponse } from "next/server";
import { getStore } from "@/lib/store";

export const runtime = "nodejs";

export async function GET() {
  const store = await getStore();
  return NextResponse.json({
    jobs: store.jobs,
    lastSyncAt: store.lastSyncAt,
    lastSyncNotes: store.lastSyncNotes,
  });
}
