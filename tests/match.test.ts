import { describe, expect, it } from "vitest";
import { rankJobs, scoreJob } from "../lib/match";
import { extractApplyEmail, isLinkedInUrl, isSafeHttpUrl, stripHtml } from "../lib/text";
import { parseProfile } from "../lib/profile";
import type { Job, Profile } from "../lib/types";

const profile: Profile = {
  name: "Ana Exemplo",
  email: "ana@example.com",
  phone: "",
  location: "Brasil",
  linkedinUrl: "https://www.linkedin.com/in/ana-exemplo",
  headline: "Desenvolvedora React",
  summary: "Construo interfaces com React e TypeScript.",
  skills: ["react", "typescript", "node"],
  targetRoles: ["desenvolvedor react", "frontend"],
  resumeText: "Experiência com React, TypeScript e Node.",
  preferRemote: true,
  autoPrepare: true,
  minScore: 55,
  maxApplications: 5,
};

function job(partial: Partial<Job> & Pick<Job, "id" | "title" | "description">): Omit<Job, "score" | "matchedSkills" | "reasons"> {
  return {
    source: "remotive",
    sourceName: "Remotive",
    sourceId: partial.id,
    company: "Empresa",
    location: "Worldwide",
    remote: true,
    url: "https://remotive.com/remote-jobs/example",
    tags: [],
    salary: "",
    publishedAt: "",
    applyEmail: null,
    ...partial,
  };
}

describe("ranking", () => {
  it("coloca a vaga de React acima da vaga de finanças", () => {
    const ranked = rankJobs(
      [
        job({
          id: "fin",
          title: "Payments Operations Specialist",
          description: "Reconciliation, ledger and banking operations.",
          tags: ["finance"],
        }),
        job({
          id: "react",
          title: "Senior React Developer",
          description: "We need React, TypeScript and Node for a remote product team.",
          tags: ["react", "typescript"],
        }),
      ],
      profile,
    );
    expect(ranked[0].id).toBe("react");
    expect(ranked[0].score).toBeGreaterThan(ranked[1].score);
    expect(ranked[0].matchedSkills).toContain("react");
  });

  it("reduz a nota quando a vaga exige morar nos EUA e o perfil está no Brasil", () => {
    const scored = scoreJob(
      job({
        id: "us",
        title: "React Developer",
        description: "Must live in the United States. React and TypeScript.",
        location: "USA",
      }),
      profile,
    );
    expect(scored.reasons.some((reason) => reason.includes("país"))).toBe(true);
  });
});

describe("text helpers", () => {
  it("remove HTML e encontra e-mail de candidatura", () => {
    const text = stripHtml("<p>Apply at <b>jobs@empresa.com</b></p>");
    expect(text).toContain("jobs@empresa.com");
    expect(extractApplyEmail(text)).toBe("jobs@empresa.com");
  });

  it("aceita só links http e perfis do LinkedIn", () => {
    expect(isSafeHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isLinkedInUrl("https://www.linkedin.com/in/ana")).toBe(true);
    expect(isLinkedInUrl("https://example.com/in/ana")).toBe(false);
  });
});

describe("profile", () => {
  it("recusa perfil sem currículo e aceita um perfil completo", () => {
    expect(parseProfile({ name: "Ana" }).error).toBeTruthy();
    const parsed = parseProfile({
      ...profile,
      skills: "react, typescript",
      targetRoles: "frontend",
    });
    expect(parsed.profile?.skills).toEqual(["react", "typescript"]);
  });
});
