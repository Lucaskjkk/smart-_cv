import type { Job } from "../types";
import { clip } from "../text";
import { asString, asStringList, completeJson } from "../llm";
import type { JobReview } from "./types";

export async function reviewJob(job: Job): Promise<JobReview> {
  const raw = (await completeJson(
    "Você revisa vagas. Responda só JSON com: summary, seniority, mustHave (lista), niceToHave (lista), blockers (lista). Use apenas o texto da vaga. Não invente requisitos.",
    `Título: ${job.title}\nEmpresa: ${job.company}\nLocal: ${job.location}\nTags: ${job.tags.join(", ")}\nDescrição:\n${clip(job.description, 3500)}`,
  )) as Record<string, unknown>;

  return {
    summary: asString(raw.summary, job.title),
    seniority: asString(raw.seniority, "não informado"),
    mustHave: asStringList(raw.mustHave),
    niceToHave: asStringList(raw.niceToHave),
    blockers: asStringList(raw.blockers, 6),
  };
}
