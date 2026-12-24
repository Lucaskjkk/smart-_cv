import type { Job, Profile } from "../types";
import { clip } from "../text";
import { asNumber, asString, asStringList, completeJson } from "../llm";
import { keepGrounded, resumeContains } from "./guard";
import type { JobReview, KnowledgeFit } from "./types";

export async function adaptKnowledge(profile: Profile, job: Job, review: JobReview): Promise<KnowledgeFit> {
  const raw = (await completeJson(
    [
      "Você adapta o conhecimento real do candidato à vaga.",
      "Responda só JSON com: fitScore (0-100), recommendApply (boolean), emphasize (lista), evidence (lista de {requirement, fromResume}), gaps (lista), doNotClaim (lista).",
      "fromResume precisa ser um trecho que exista no currículo. Não invente experiência, empresa, número ou formação.",
      "recommendApply deve ser falso se faltar um requisito eliminatório que o currículo não cobre.",
    ].join(" "),
    [
      `Vaga: ${job.title} na ${job.company}`,
      `Revisão: ${JSON.stringify(review)}`,
      `Habilidades declaradas: ${profile.skills.join(", ")}`,
      `Cargos buscados: ${profile.targetRoles.join(", ")}`,
      `Currículo:\n${clip(profile.resumeText, 5000)}`,
    ].join("\n"),
  )) as Record<string, unknown>;

  const evidence = Array.isArray(raw.evidence)
    ? raw.evidence
        .map((item) => {
          if (!item || typeof item !== "object") return null;
          const row = item as Record<string, unknown>;
          const requirement = asString(row.requirement);
          const fromResume = asString(row.fromResume);
          if (!requirement || !fromResume || !resumeContains(profile.resumeText, fromResume)) return null;
          return { requirement, fromResume };
        })
        .filter((item): item is { requirement: string; fromResume: string } => Boolean(item))
        .slice(0, 8)
    : [];

  const fitScore = Math.max(0, Math.min(100, Math.round(asNumber(raw.fitScore, 0))));
  return {
    fitScore,
    recommendApply: Boolean(raw.recommendApply) && fitScore >= 40,
    emphasize: keepGrounded(asStringList(raw.emphasize), profile.resumeText, profile.skills),
    evidence,
    gaps: asStringList(raw.gaps),
    doNotClaim: asStringList(raw.doNotClaim),
  };
}
