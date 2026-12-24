import { NextResponse } from "next/server";
import { prepareApplications } from "@/lib/apply";
import { rankJobs } from "@/lib/match";
import { profileReady } from "@/lib/profile";
import { collectJobs } from "@/lib/sources";
import { updateStore } from "@/lib/store";

export const runtime = "nodejs";

export async function POST() {
  const collected = await collectJobs();
  if (collected.jobs.length === 0) {
    return NextResponse.json(
      { error: "Nenhuma fonte de vagas respondeu.", notes: collected.notes },
      { status: 502 },
    );
  }

  const store = await updateStore(async (current) => {
    const profile = current.profile;
    const jobs = profile ? rankJobs(collected.jobs, profile) : collected.jobs.map((job) => ({
      ...job,
      score: 0,
      matchedSkills: [],
      reasons: ["Salve o perfil para ranquear esta vaga"],
    }));

    let applications = current.applications;
    if (profileReady(profile) && profile.autoPrepare) {
      const created = await prepareApplications({ ...current, jobs }, profile, jobs);
      applications = [...created, ...current.applications];
    }

    return {
      ...current,
      jobs,
      applications,
      lastSyncAt: new Date().toISOString(),
      lastSyncNotes: collected.notes,
    };
  });

  return NextResponse.json({
    jobs: store.jobs,
    applications: store.applications,
    lastSyncAt: store.lastSyncAt,
    lastSyncNotes: store.lastSyncNotes,
  });
}
