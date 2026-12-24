import { randomUUID } from "node:crypto";
import { runApplicationPipeline } from "./agents/pipeline";
import { sendApplicationEmail } from "./mail";
import type { Application, Job, Profile, Store } from "./types";

export async function prepareApplications(store: Store, profile: Profile, jobs: Job[]): Promise<Application[]> {
  const already = new Set(store.applications.map((item) => item.jobId));
  const selected = jobs
    .filter((job) => job.score >= profile.minScore && !already.has(job.id))
    .slice(0, Math.max(1, Math.min(profile.maxApplications, 15)));

  const created: Application[] = [];
  for (const job of selected) {
    const now = new Date().toISOString();
    const pipeline = await runApplicationPipeline(profile, job);
    const coverLetter = pipeline.packet.coverLetter;
    const tailoredResume = pipeline.packet.resume;

    let status: Application["status"] = "prepared";
    let channel: Application["channel"] = job.applyEmail ? "email" : "external";
    let note = pipeline.send.reason;

    if (pipeline.send.action === "send_email" && job.applyEmail) {
      try {
        await sendApplicationEmail({
          to: job.applyEmail,
          replyTo: profile.email,
          subject: `Candidatura: ${job.title} — ${profile.name}`,
          text: `${coverLetter}\n\n---\n${tailoredResume}`,
        });
        status = "sent";
        channel = "email";
        note = `Currículo adaptado enviado para ${job.applyEmail}.`;
      } catch (error) {
        note = error instanceof Error ? `Falha no envio: ${error.message}` : "Falha no envio do e-mail.";
      }
    }

    created.push({
      id: randomUUID(),
      jobId: job.id,
      jobTitle: job.title,
      company: job.company,
      jobUrl: job.url,
      sourceName: job.sourceName,
      status,
      channel,
      coverLetter,
      tailoredResume,
      fitScore: pipeline.fit?.fitScore ?? null,
      usedLlm: pipeline.usedLlm,
      steps: pipeline.steps,
      createdAt: now,
      updatedAt: now,
      note,
    });
  }
  return created;
}
