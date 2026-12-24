import type { Job, Profile } from "../types";
import { clip } from "../text";
import { asString, asStringList, completeJson } from "../llm";
import { keepGrounded } from "./guard";
import type { JobReview, KnowledgeFit, TailoredPacket } from "./types";

export async function writeTailoredPacket(
  profile: Profile,
  job: Job,
  review: JobReview,
  fit: KnowledgeFit,
): Promise<TailoredPacket> {
  const raw = (await completeJson(
    [
      "Você monta um currículo e uma carta para uma vaga específica.",
      "Responda só JSON com: headline, summary, skills (lista), resume, coverLetter.",
      "O currículo é flexível: reordene e destaque só o que já está no currículo original.",
      "Não invente experiência, empresa, número, formação ou habilidade.",
      "Não mencione itens de doNotClaim. Escreva em português, em primeira pessoa na carta.",
      "O currículo precisa incluir nome, e-mail e LinkedIn quando existirem.",
    ].join(" "),
    [
      `Candidato: ${profile.name}`,
      `E-mail: ${profile.email}`,
      `Telefone: ${profile.phone}`,
      `Local: ${profile.location}`,
      `LinkedIn: ${profile.linkedinUrl}`,
      `Vaga: ${job.title} na ${job.company}`,
      `Revisão: ${JSON.stringify(review)}`,
      `Adaptação: ${JSON.stringify(fit)}`,
      `Currículo original:\n${clip(profile.resumeText, 6000)}`,
    ].join("\n"),
  )) as Record<string, unknown>;

  const skills = keepGrounded(asStringList(raw.skills, 16), profile.resumeText, profile.skills);
  const resume = asString(raw.resume);
  const coverLetter = asString(raw.coverLetter);
  if (resume.length < 40 || coverLetter.length < 40) {
    throw new Error("A LLM devolveu um currículo ou carta curtos demais");
  }

  return {
    headline: asString(raw.headline, profile.headline || job.title),
    summary: asString(raw.summary, profile.summary),
    skills: skills.length > 0 ? skills : fit.emphasize,
    resume,
    coverLetter,
  };
}
