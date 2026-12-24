import { NextResponse } from "next/server";
import { parseProfile } from "@/lib/profile";
import { getStore, updateStore } from "@/lib/store";
import { rankJobs } from "@/lib/match";

export const runtime = "nodejs";

export async function GET() {
  const store = await getStore();
  return NextResponse.json({ profile: store.profile });
}

export async function PUT(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = parseProfile(body);
  if (!parsed.profile) {
    return NextResponse.json({ error: parsed.error ?? "Perfil inválido" }, { status: 400 });
  }

  const store = await updateStore((current) => ({
    ...current,
    profile: parsed.profile!,
    jobs: rankJobs(
      current.jobs.map((job) => ({
        id: job.id,
        source: job.source,
        sourceName: job.sourceName,
        sourceId: job.sourceId,
        title: job.title,
        company: job.company,
        location: job.location,
        remote: job.remote,
        url: job.url,
        description: job.description,
        tags: job.tags,
        salary: job.salary,
        publishedAt: job.publishedAt,
        applyEmail: job.applyEmail,
      })),
      parsed.profile!,
    ),
  }));

  return NextResponse.json({ profile: store.profile });
}
