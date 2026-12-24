export type AgentName = "review" | "adapt" | "resume" | "send";

export type AgentStep = {
  agent: AgentName;
  title: string;
  status: "done" | "skipped" | "failed";
  summary: string;
};

export type JobReview = {
  summary: string;
  seniority: string;
  mustHave: string[];
  niceToHave: string[];
  blockers: string[];
};

export type KnowledgeFit = {
  fitScore: number;
  recommendApply: boolean;
  emphasize: string[];
  evidence: Array<{ requirement: string; fromResume: string }>;
  gaps: string[];
  doNotClaim: string[];
};

export type TailoredPacket = {
  headline: string;
  summary: string;
  skills: string[];
  resume: string;
  coverLetter: string;
};

export type SendDecision = {
  action: "send_email" | "hold";
  reason: string;
};
