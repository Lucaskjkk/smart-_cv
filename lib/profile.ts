import { EMPTY_PROFILE, type Profile } from "./types";
import { isLinkedInUrl, splitList } from "./text";

function asString(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function asBool(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function asNumber(value: unknown, fallback: number, min: number, max: number): number {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(min, Math.min(max, Math.round(parsed)));
}

export function parseProfile(input: unknown): { profile?: Profile; error?: string } {
  if (!input || typeof input !== "object") return { error: "Perfil inválido" };
  const body = input as Record<string, unknown>;
  const linkedinUrl = asString(body.linkedinUrl, 300);
  if (!isLinkedInUrl(linkedinUrl)) return { error: "Informe um link do LinkedIn válido, começando com https://" };

  const skills = Array.isArray(body.skills)
    ? body.skills.map((item) => String(item).trim()).filter(Boolean).slice(0, 40)
    : splitList(asString(body.skills, 1000));
  const targetRoles = Array.isArray(body.targetRoles)
    ? body.targetRoles.map((item) => String(item).trim()).filter(Boolean).slice(0, 12)
    : splitList(asString(body.targetRoles, 500));

  const profile: Profile = {
    ...EMPTY_PROFILE,
    name: asString(body.name, 120),
    email: asString(body.email, 180),
    phone: asString(body.phone, 40),
    location: asString(body.location, 120),
    linkedinUrl,
    headline: asString(body.headline, 180),
    summary: asString(body.summary, 2000),
    skills,
    targetRoles,
    resumeText: asString(body.resumeText, 20000),
    preferRemote: asBool(body.preferRemote, true),
    autoPrepare: asBool(body.autoPrepare, true),
    minScore: asNumber(body.minScore, 55, 0, 100),
    maxApplications: asNumber(body.maxApplications, 5, 1, 15),
  };

  if (!profile.name) return { error: "Informe o seu nome" };
  if (!profile.email || !profile.email.includes("@")) return { error: "Informe um e-mail válido" };
  if (profile.targetRoles.length === 0) return { error: "Informe pelo menos um cargo que você está buscando" };
  if (!profile.resumeText) return { error: "Cole o currículo ou envie um arquivo" };
  return { profile };
}

export function profileReady(profile: Profile | null): profile is Profile {
  return Boolean(profile?.name && profile.email && profile.resumeText && profile.targetRoles.length > 0);
}
