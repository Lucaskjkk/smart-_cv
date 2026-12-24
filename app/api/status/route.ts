import { NextResponse } from "next/server";
import { llmConfigured, llmModel } from "@/lib/llm";
import { smtpConfigured } from "@/lib/mail";
import { profileReady } from "@/lib/profile";
import { getStore } from "@/lib/store";

export const runtime = "nodejs";

export async function GET() {
  const store = await getStore();
  const jobs = store.jobs;
  const best = jobs.filter((job) => job.score >= (store.profile?.minScore ?? 55)).length;
  return NextResponse.json({
    profileReady: profileReady(store.profile),
    profileName: store.profile?.name ?? "",
    jobCount: jobs.length,
    bestCount: best,
    applicationCount: store.applications.length,
    sentCount: store.applications.filter((item) => item.status === "sent").length,
    lastSyncAt: store.lastSyncAt,
    lastSyncNotes: store.lastSyncNotes,
    smtpConfigured: smtpConfigured(),
    modelConfigured: llmConfigured(),
    modelName: llmConfigured() ? llmModel() : "",
    topJobs: jobs.slice(0, 5),
  });
}
