import { NextResponse } from "next/server";
import { getStore, updateStore } from "@/lib/store";
import type { ApplicationStatus } from "@/lib/types";

export const runtime = "nodejs";

const STATUSES: ApplicationStatus[] = ["prepared", "sent", "opened", "skipped"];

export async function GET() {
  const store = await getStore();
  return NextResponse.json({ applications: store.applications });
}

export async function PATCH(request: Request) {
  const body = (await request.json().catch(() => null)) as { id?: string; status?: ApplicationStatus } | null;
  if (!body?.id || !body.status || !STATUSES.includes(body.status)) {
    return NextResponse.json({ error: "Atualização inválida" }, { status: 400 });
  }

  const store = await updateStore((current) => ({
    ...current,
    applications: current.applications.map((item) =>
      item.id === body.id ? { ...item, status: body.status!, updatedAt: new Date().toISOString() } : item,
    ),
  }));

  return NextResponse.json({ applications: store.applications });
}
