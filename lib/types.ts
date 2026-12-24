export type JobSource = "remotive" | "remoteok" | "jobicy" | "arbeitnow";

export type Profile = {
  name: string;
  email: string;
  phone: string;
  location: string;
  linkedinUrl: string;
  headline: string;
  summary: string;
  skills: string[];
  targetRoles: string[];
  resumeText: string;
  preferRemote: boolean;
  autoPrepare: boolean;
  minScore: number;
  maxApplications: number;
};

export type Job = {
  id: string;
  source: JobSource;
  sourceName: string;
  sourceId: string;
  title: string;
  company: string;
  location: string;
  remote: boolean;
  url: string;
  description: string;
  tags: string[];
  salary: string;
  publishedAt: string;
  applyEmail: string | null;
  score: number;
  matchedSkills: string[];
  reasons: string[];
};

export type ApplicationStatus = "prepared" | "sent" | "opened" | "skipped";

export type ApplicationAgentStep = {
  agent: "review" | "adapt" | "resume" | "send";
  title: string;
  status: "done" | "skipped" | "failed";
  summary: string;
};

export type Application = {
  id: string;
  jobId: string;
  jobTitle: string;
  company: string;
  jobUrl: string;
  sourceName: string;
  status: ApplicationStatus;
  channel: "email" | "external";
  coverLetter: string;
  tailoredResume: string;
  fitScore: number | null;
  usedLlm: boolean;
  steps: ApplicationAgentStep[];
  createdAt: string;
  updatedAt: string;
  note: string;
};

export type Store = {
  profile: Profile | null;
  jobs: Job[];
  applications: Application[];
  lastSyncAt: string | null;
  lastSyncNotes: string[];
};

export const EMPTY_PROFILE: Profile = {
  name: "",
  email: "",
  phone: "",
  location: "",
  linkedinUrl: "",
  headline: "",
  summary: "",
  skills: [],
  targetRoles: [],
  resumeText: "",
  preferRemote: true,
  autoPrepare: true,
  minScore: 55,
  maxApplications: 5,
};
