import type { Job, Profile } from "./types";
import { normalize, tokenize, unique } from "./text";

const US_ONLY = [
  "usa only",
  "united states only",
  "us only",
  "must be located in the us",
  "must live in the united states",
  "authorized to work in the united states",
];

function haystack(job: Pick<Job, "title" | "company" | "description" | "tags" | "location">): string {
  return normalize([job.title, job.company, job.location, job.tags.join(" "), job.description].join(" "));
}

function roleHit(jobText: string, title: string, role: string): boolean {
  const roleTokens = tokenize(role).filter((token) => token.length > 2);
  if (roleTokens.length === 0) return false;
  const titleNorm = normalize(title);
  if (titleNorm.includes(normalize(role))) return true;
  const hits = roleTokens.filter((token) => jobText.includes(token) || titleNorm.includes(token));
  return hits.length >= Math.min(2, roleTokens.length) || hits.length === roleTokens.length;
}

export function scoreJob(job: Omit<Job, "score" | "matchedSkills" | "reasons">, profile: Profile): Job {
  const text = haystack(job);
  const title = job.title;
  const reasons: string[] = [];
  let score = 20;

  const matchedRoles = profile.targetRoles.filter((role) => roleHit(text, title, role));
  if (matchedRoles.length > 0) {
    score += Math.min(35, 18 + matchedRoles.length * 8);
    reasons.push(`Cargo alinhado: ${matchedRoles.slice(0, 2).join(", ")}`);
  }

  const matchedSkills = unique(
    profile.skills.filter((skill) => {
      const needle = normalize(skill);
      return needle.length >= 2 && (text.includes(needle) || job.tags.some((tag) => normalize(tag).includes(needle)));
    }),
  );
  if (matchedSkills.length > 0) {
    score += Math.min(30, matchedSkills.length * 6);
    reasons.push(`Habilidades encontradas: ${matchedSkills.slice(0, 5).join(", ")}`);
  }

  if (profile.preferRemote && job.remote) {
    score += 8;
    reasons.push("Vaga remota");
  } else if (profile.preferRemote && !job.remote) {
    score -= 6;
  }

  const location = normalize(profile.location);
  const jobLocation = normalize(`${job.location} ${job.description.slice(0, 400)}`);
  if (location) {
    if (jobLocation.includes(location) || jobLocation.includes("worldwide") || jobLocation.includes("anywhere") || jobLocation.includes("latam") || jobLocation.includes("latin america") || jobLocation.includes("brazil") || jobLocation.includes("brasil")) {
      score += 8;
      reasons.push("Localização compatível");
    }
  }

  const brazilLike = /brasil|brazil|latam|sao paulo|são paulo|rio/.test(location);
  if (brazilLike && US_ONLY.some((phrase) => text.includes(phrase))) {
    score -= 25;
    reasons.push("Restrição de país pode impedir a candidatura");
  }

  if (profile.headline && roleHit(text, title, profile.headline)) {
    score += 6;
  }

  score = Math.max(0, Math.min(100, Math.round(score)));
  if (reasons.length === 0) reasons.push("Pouca sobreposição com o perfil informado");

  return { ...job, score, matchedSkills, reasons };
}

export function rankJobs(jobs: Array<Omit<Job, "score" | "matchedSkills" | "reasons">>, profile: Profile): Job[] {
  return jobs.map((job) => scoreJob(job, profile)).sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
}
