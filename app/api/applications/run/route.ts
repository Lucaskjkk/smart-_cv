import { NextResponse } from "next/server";
import { prepareApplications } from "@/lib/apply";
import { profileReady } from "@/lib/profile";
import { updateStore } from "@/lib/store";

export const runtime = "nodejs";

export async function POST() {
  let error: string | null = null;
  const store = await updateStore(async (current) => {
    if (!profileReady(current.profile)) {
      error = "Salve o perfil com nome, e-mail, cargos e currículo antes de candidatar.";
      return current;
    }
    if (current.jobs.length === 0) {
      error = "Busque as vagas antes de preparar candidaturas.";
      return current;
    }
    const created = await prepareApplications(current, current.profile, current.jobs);
    return { ...current, applications: [...created, ...current.applications] };
  });

  if (error) return NextResponse.json({ error }, { status: 400 });
  return NextResponse.json({ applications: store.applications });
}
