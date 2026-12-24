import type { Job, Profile } from "../types";
import { buildCoverLetter, buildTailoredResume } from "../letter";
import { llmConfigured } from "../llm";
import { adaptKnowledge } from "./adapt";
import { reviewJob } from "./review";
import { writeTailoredPacket } from "./resume";
import { decideSend } from "./send";
import type { AgentStep, KnowledgeFit, SendDecision, TailoredPacket } from "./types";

export type PipelineResult = {
  packet: TailoredPacket;
  fit: KnowledgeFit | null;
  send: SendDecision;
  steps: AgentStep[];
  usedLlm: boolean;
};

function localPacket(profile: Profile, job: Job): TailoredPacket {
  return {
    headline: profile.headline || job.title,
    summary: profile.summary,
    skills: job.matchedSkills,
    resume: buildTailoredResume(profile, job),
    coverLetter: buildCoverLetter(profile, job),
  };
}

export async function runApplicationPipeline(profile: Profile, job: Job): Promise<PipelineResult> {
  const steps: AgentStep[] = [];

  if (!llmConfigured()) {
    const packet = localPacket(profile, job);
    const send = decideSend(profile, job, null);
    return {
      packet,
      fit: null,
      send,
      usedLlm: false,
      steps: [
        { agent: "review", title: "Revisar vaga", status: "skipped", summary: "Sem OPENAI_API_KEY, a vaga segue só com a nota local." },
        { agent: "adapt", title: "Adaptar conhecimento", status: "skipped", summary: "Sem LLM, o destaque usa as habilidades que já cruzaram com a vaga." },
        { agent: "resume", title: "Montar currículo", status: "done", summary: "Currículo e carta montados pelo modelo local." },
        { agent: "send", title: "Enviar candidatura", status: "done", summary: send.reason },
      ],
    };
  }

  try {
    const review = await reviewJob(job);
    steps.push({
      agent: "review",
      title: "Revisar vaga",
      status: "done",
      summary: `${review.summary} Requisitos: ${review.mustHave.slice(0, 4).join(", ") || "não listados"}.`,
    });

    const fit = await adaptKnowledge(profile, job, review);
    steps.push({
      agent: "adapt",
      title: "Adaptar conhecimento",
      status: "done",
      summary: `Encaixe ${fit.fitScore}. Destaques: ${fit.emphasize.slice(0, 4).join(", ") || "nenhum trecho confirmado"}.`,
    });

    const packet = await writeTailoredPacket(profile, job, review, fit);
    steps.push({
      agent: "resume",
      title: "Montar currículo",
      status: "done",
      summary: `Currículo flexível montado para ${job.title}.`,
    });

    const send = decideSend(profile, job, fit);
    steps.push({
      agent: "send",
      title: "Enviar candidatura",
      status: "done",
      summary: send.reason,
    });

    return { packet, fit, send, steps, usedLlm: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "falha na LLM";
    const packet = localPacket(profile, job);
    const send = decideSend(profile, job, null);
    steps.push({
      agent: steps.length === 0 ? "review" : steps.length === 1 ? "adapt" : "resume",
      title: "Pipeline da LLM",
      status: "failed",
      summary: `${message}. O app voltou ao currículo local.`,
    });
    steps.push({ agent: "send", title: "Enviar candidatura", status: "done", summary: send.reason });
    return { packet, fit: null, send, steps, usedLlm: false };
  }
}
