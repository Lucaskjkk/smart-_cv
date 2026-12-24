import type { Job, Profile } from "../types";
import { smtpConfigured } from "../mail";
import type { KnowledgeFit, SendDecision } from "./types";

export function decideSend(profile: Profile, job: Job, fit: KnowledgeFit | null): SendDecision {
  if (fit && !fit.recommendApply) {
    return {
      action: "hold",
      reason: "Os agentes não recomendaram envio automático para esta vaga. O material ficou pronto para revisão.",
    };
  }
  if (!job.applyEmail) {
    return {
      action: "hold",
      reason: "A vaga não publica e-mail de candidatura. O currículo flexível está pronto para o link oficial.",
    };
  }
  if (!smtpConfigured() || !profile.email) {
    return {
      action: "hold",
      reason: `A vaga publica o e-mail ${job.applyEmail}. O envio automático só acontece com SMTP configurado.`,
    };
  }
  return {
    action: "send_email",
    reason: `Enviar o currículo adaptado para ${job.applyEmail}.`,
  };
}
