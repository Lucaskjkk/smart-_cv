import type { Job, Profile } from "./types";
import { clip } from "./text";

function skillsLine(job: Job, profile: Profile): string {
  const skills = job.matchedSkills.length > 0 ? job.matchedSkills : profile.skills.slice(0, 6);
  return skills.length > 0 ? skills.join(", ") : "as experiências descritas no currículo";
}

export function buildCoverLetter(profile: Profile, job: Job): string {
  const name = profile.name || "Candidato";
  const lines = [
    `Olá, equipe da ${job.company},`,
    "",
    `Meu nome é ${name} e tenho interesse na vaga de ${job.title}.`,
    profile.headline ? profile.headline : "",
    "",
    `A vaga conversa com o meu perfil principalmente por: ${skillsLine(job, profile)}.`,
    profile.summary ? clip(profile.summary, 500) : "",
    "",
    profile.location ? `Localização: ${profile.location}` : "",
    profile.linkedinUrl ? `LinkedIn: ${profile.linkedinUrl}` : "",
    profile.email ? `E-mail: ${profile.email}` : "",
    profile.phone ? `Telefone: ${profile.phone}` : "",
    "",
    "Segue o currículo adaptado para esta vaga. Fico à disposição para conversar.",
    "",
    "Atenciosamente,",
    name,
  ];
  return lines.filter((line, index, all) => line !== "" || all[index - 1] !== "").join("\n").trim();
}

export function buildTailoredResume(profile: Profile, job: Job): string {
  const header = [
    profile.name || "Nome não informado",
    profile.headline,
    [profile.email, profile.phone, profile.location].filter(Boolean).join(" · "),
    profile.linkedinUrl,
  ]
    .filter(Boolean)
    .join("\n");

  const focus = [
    `Candidatura: ${job.title} — ${job.company}`,
    job.matchedSkills.length > 0 ? `Destaques para esta vaga: ${job.matchedSkills.join(", ")}` : "",
    profile.summary,
  ]
    .filter(Boolean)
    .join("\n");

  const skills = profile.skills.length > 0 ? `Habilidades\n${profile.skills.join(", ")}` : "";
  const body = profile.resumeText.trim() || "Currículo ainda não foi colado no perfil.";

  return [header, "", focus, "", skills, "", body].filter((block) => block !== "").join("\n");
}

export async function maybeRewriteWithModel(profile: Profile, job: Job, draft: string): Promise<string> {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) return draft;

  const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      temperature: 0.3,
      messages: [
        {
          role: "system",
          content:
            "Reescreva a carta em português, em primeira pessoa, sem inventar experiências, empresas, números ou formação que não estejam no currículo. Mantenha no máximo 220 palavras.",
        },
        {
          role: "user",
          content: `Vaga: ${job.title} na ${job.company}\nDescrição: ${clip(job.description, 1800)}\n\nCurrículo:\n${clip(profile.resumeText, 3500)}\n\nRascunho:\n${draft}`,
        },
      ],
    }),
    signal: AbortSignal.timeout(20000),
  });

  if (!response.ok) return draft;
  const data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
  const text = data.choices?.[0]?.message?.content?.trim();
  return text || draft;
}
