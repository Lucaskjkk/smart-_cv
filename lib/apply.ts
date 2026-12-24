import { randomUUID } from "node:crypto";
import type { Application, Job, Profile, Store } from "./types";
import { buildCoverLetter, buildTailoredResume, maybeRewriteWithModel } from "./letter";
import { sendApplicationEmail, smtpConfigured } from "./mail";

export async function prepareApplications(store: Store, profile: Profile, jobs: Job[]): Promise<Application[]> {
  const already = new Set(store.applications.map((item) => item.jobId));
  const selected = jobs
    .filter((job) => job.score >= profile.minScore && !already.has(job.id))
    .slice(0, Math.max(1, Math.min(profile.maxApplications, 15)));

  const created: Application[] = [];
  for (const job of selected) {
    const now = new Date().toISOString();
    const draft = buildCoverLetter(profile, job);
    const coverLetter = await maybeRewriteWithModel(profile, job, draft);
    const tailoredResume = buildTailoredResume(profile, job);
    const canEmail = Boolean(job.applyEmail && smtpConfigured() && profile.email);

    let status: Application["status"] = "prepared";
    let channel: Application["channel"] = job.applyEmail ? "email" : "external";
    let note = job.applyEmail
      ? `A vaga publica o e-mail ${job.applyEmail}. O envio automático só acontece se o SMTP estiver configurado.`
      : "A candidatura precisa ser concluída no link oficial da vaga. O currículo e a carta já estão prontos.";

    if (canEmail && job.applyEmail) {
      try {
        await sendApplicationEmail({
          to: job.applyEmail,
          replyTo: profile.email,
          subject: `Candidatura: ${job.title} — ${profile.name}`,
          text: `${coverLetter}\n\n---\n${tailoredResume}`,
        });
        status = "sent";
        channel = "email";
        note = `Currículo enviado para ${job.applyEmail}.`;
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
      createdAt: now,
      updatedAt: now,
      note,
    });
  }
  return created;
}
