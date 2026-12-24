import { afterEach, describe, expect, it, vi } from "vitest";
import { decideSend } from "../lib/agents/send";
import { keepGrounded, resumeContains } from "../lib/agents/guard";
import { runApplicationPipeline } from "../lib/agents/pipeline";
import { parseJsonContent } from "../lib/llm";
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
  targetRoles: ["frontend"],
  resumeText: "Ana Exemplo. Experiência com React, TypeScript e Node em produtos web.",
  preferRemote: true,
  autoPrepare: true,
  minScore: 55,
  maxApplications: 5,
};

const job: Job = {
  id: "remotive:1",
  source: "remotive",
  sourceName: "Remotive",
  sourceId: "1",
  title: "React Developer",
  company: "Empresa",
  location: "Worldwide",
  remote: true,
  url: "https://remotive.com/remote-jobs/example",
  description: "We need React and TypeScript. Apply at jobs@empresa.com",
  tags: ["react"],
  salary: "",
  publishedAt: "",
  applyEmail: "jobs@empresa.com",
  score: 80,
  matchedSkills: ["react", "typescript"],
  reasons: ["Cargo alinhado"],
};

afterEach(() => {
  vi.unstubAllGlobals();
  delete process.env.OPENAI_API_KEY;
  delete process.env.SMTP_HOST;
  delete process.env.SMTP_FROM;
});

describe("agent guards", () => {
  it("aceita só trechos que existem no currículo", () => {
    expect(resumeContains(profile.resumeText, "Experiência com React")).toBe(true);
    expect(resumeContains(profile.resumeText, "10 anos de Kubernetes")).toBe(false);
    expect(keepGrounded(["react", "kubernetes"], profile.resumeText, profile.skills)).toEqual(["react"]);
  });

  it("lê JSON mesmo quando a LLM devolve cerca de código", () => {
    expect(parseJsonContent("```json\n{\"ok\":true}\n```")).toEqual({ ok: true });
  });
});

describe("send agent", () => {
  it("segura o envio quando a vaga não tem e-mail ou o encaixe é baixo", () => {
    expect(decideSend(profile, { ...job, applyEmail: null }, null).action).toBe("hold");
    expect(
      decideSend(profile, job, {
        fitScore: 20,
        recommendApply: false,
        emphasize: [],
        evidence: [],
        gaps: ["inglês"],
        doNotClaim: [],
      }).action,
    ).toBe("hold");
  });
});

describe("pipeline", () => {
  it("sem chave, monta o material local e registra os agentes pulados", async () => {
    const result = await runApplicationPipeline(profile, job);
    expect(result.usedLlm).toBe(false);
    expect(result.packet.coverLetter).toContain("Ana Exemplo");
    expect(result.steps.some((step) => step.status === "skipped")).toBe(true);
  });

  it("com chave, percorre revisão, adaptação e currículo", async () => {
    process.env.OPENAI_API_KEY = "test-key";
    const replies = [
      { summary: "Vaga de React", seniority: "pleno", mustHave: ["React"], niceToHave: ["TypeScript"], blockers: [] },
      {
        fitScore: 82,
        recommendApply: true,
        emphasize: ["react", "kubernetes"],
        evidence: [{ requirement: "React", fromResume: "Experiência com React" }],
        gaps: [],
        doNotClaim: ["kubernetes"],
      },
      {
        headline: "Desenvolvedora React",
        summary: "React e TypeScript",
        skills: ["react", "typescript"],
        resume: "Ana Exemplo\nDesenvolvedora React com TypeScript e Node em produtos web.",
        coverLetter: "Olá, equipe da Empresa. Meu nome é Ana Exemplo e tenho interesse na vaga de React Developer.",
      },
    ];
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => ({ choices: [{ message: { content: JSON.stringify(replies.shift()) } }] }),
      })),
    );

    const result = await runApplicationPipeline(profile, job);
    expect(result.usedLlm).toBe(true);
    expect(result.fit?.emphasize).toEqual(["react"]);
    expect(result.packet.resume).toContain("Ana Exemplo");
    expect(result.steps.map((step) => step.agent)).toEqual(["review", "adapt", "resume", "send"]);
    expect(result.send.action).toBe("hold");
  });
});
