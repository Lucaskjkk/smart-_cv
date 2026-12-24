import type { Job, JobSource } from "./types";
import { clip, extractApplyEmail, isSafeHttpUrl, stripHtml } from "./text";

type RawJob = Omit<Job, "score" | "matchedSkills" | "reasons">;

const ALLOWED_HOSTS = new Set(["remotive.com", "remoteok.com", "jobicy.com", "www.arbeitnow.com"]);

const SOURCE_LABEL: Record<JobSource, string> = {
  remotive: "Remotive",
  remoteok: "Remote OK",
  jobicy: "Jobicy",
  arbeitnow: "Arbeitnow",
};

async function fetchJson(url: string): Promise<unknown> {
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" || !ALLOWED_HOSTS.has(parsed.hostname)) {
    throw new Error("Fonte de vagas não permitida");
  }
  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": "smart-cv/0.1 (local job search; https://github.com)",
    },
    signal: AbortSignal.timeout(20000),
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`${parsed.hostname} respondeu ${response.status}`);
  }
  return response.json();
}

function makeJob(input: {
  source: JobSource;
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
}): RawJob | null {
  const title = input.title.trim();
  const url = input.url.trim();
  if (!title || !isSafeHttpUrl(url)) return null;
  const description = clip(stripHtml(input.description || ""), 6000);
  return {
    id: `${input.source}:${input.sourceId}`,
    source: input.source,
    sourceName: SOURCE_LABEL[input.source],
    sourceId: String(input.sourceId),
    title,
    company: input.company.trim() || "Empresa não informada",
    location: input.location.trim() || (input.remote ? "Remoto" : "Não informado"),
    remote: input.remote,
    url,
    description,
    tags: input.tags.map((tag) => String(tag).trim()).filter(Boolean).slice(0, 24),
    salary: input.salary.trim(),
    publishedAt: input.publishedAt,
    applyEmail: extractApplyEmail(`${input.description} ${description}`),
  };
}

async function fromRemotive(): Promise<RawJob[]> {
  const data = (await fetchJson("https://remotive.com/api/remote-jobs")) as {
    jobs?: Array<Record<string, unknown>>;
  };
  return (data.jobs ?? [])
    .map((job) =>
      makeJob({
        source: "remotive",
        sourceId: String(job.id ?? ""),
        title: String(job.title ?? ""),
        company: String(job.company_name ?? ""),
        location: String(job.candidate_required_location ?? "Remoto"),
        remote: true,
        url: String(job.url ?? ""),
        description: String(job.description ?? ""),
        tags: Array.isArray(job.tags) ? job.tags.map(String) : [],
        salary: String(job.salary ?? ""),
        publishedAt: String(job.publication_date ?? ""),
      }),
    )
    .filter((job): job is RawJob => Boolean(job));
}

async function fromRemoteOk(): Promise<RawJob[]> {
  const data = (await fetchJson("https://remoteok.com/api")) as Array<Record<string, unknown>>;
  const rows = Array.isArray(data) ? data.slice(1) : [];
  return rows
    .map((job) =>
      makeJob({
        source: "remoteok",
        sourceId: String(job.id ?? job.slug ?? ""),
        title: String(job.position ?? ""),
        company: String(job.company ?? ""),
        location: String(job.location ?? "Remoto"),
        remote: true,
        url: String(job.url ?? (job.slug ? `https://remoteok.com/remote-jobs/${job.slug}` : "")),
        description: String(job.description ?? ""),
        tags: Array.isArray(job.tags) ? job.tags.map(String) : [],
        salary:
          job.salary_min || job.salary_max
            ? `${job.salary_min ?? ""}-${job.salary_max ?? ""}`.replace(/^-|-$/g, "")
            : "",
        publishedAt: String(job.date ?? ""),
      }),
    )
    .filter((job): job is RawJob => Boolean(job));
}

async function fromJobicy(): Promise<RawJob[]> {
  const data = (await fetchJson("https://jobicy.com/api/jobs?count=50")) as {
    jobs?: Array<Record<string, unknown>>;
  };
  return (data.jobs ?? [])
    .map((job) =>
      makeJob({
        source: "jobicy",
        sourceId: String(job.id ?? ""),
        title: String(job.jobTitle ?? ""),
        company: String(job.companyName ?? ""),
        location: String(job.jobGeo ?? "Remoto"),
        remote: true,
        url: String(job.url ?? ""),
        description: String(job.jobDescription ?? job.jobExcerpt ?? ""),
        tags: [
          ...(Array.isArray(job.jobIndustry) ? job.jobIndustry.map(String) : []),
          ...(Array.isArray(job.jobType) ? job.jobType.map(String) : []),
        ],
        salary: "",
        publishedAt: String(job.pubDate ?? ""),
      }),
    )
    .filter((job): job is RawJob => Boolean(job));
}

async function fromArbeitnow(): Promise<RawJob[]> {
  const data = (await fetchJson("https://www.arbeitnow.com/api/job-board-api?page=1")) as {
    data?: Array<Record<string, unknown>>;
  };
  return (data.data ?? [])
    .map((job) => {
      const remote = String(job.remote).toLowerCase() === "true";
      return makeJob({
        source: "arbeitnow",
        sourceId: String(job.slug ?? ""),
        title: String(job.title ?? ""),
        company: String(job.company_name ?? ""),
        location: String(job.location ?? ""),
        remote,
        url: String(job.url ?? ""),
        description: String(job.description ?? ""),
        tags: Array.isArray(job.tags) ? job.tags.map(String) : [],
        salary: "",
        publishedAt: job.created_at ? new Date(Number(job.created_at) * 1000).toISOString() : "",
      });
    })
    .filter((job): job is RawJob => Boolean(job));
}

export async function collectJobs(): Promise<{ jobs: RawJob[]; notes: string[] }> {
  const tasks: Array<[JobSource, () => Promise<RawJob[]>]> = [
    ["remotive", fromRemotive],
    ["remoteok", fromRemoteOk],
    ["jobicy", fromJobicy],
    ["arbeitnow", fromArbeitnow],
  ];

  const notes: string[] = [];
  const jobs: RawJob[] = [];
  const seen = new Set<string>();

  const results = await Promise.allSettled(tasks.map(([, load]) => load()));
  results.forEach((result, index) => {
    const source = tasks[index][0];
    if (result.status === "rejected") {
      const message = result.reason instanceof Error ? result.reason.message : "falha desconhecida";
      notes.push(`${SOURCE_LABEL[source]}: ${message}`);
      return;
    }
    notes.push(`${SOURCE_LABEL[source]}: ${result.value.length} vagas`);
    for (const job of result.value) {
      const key = `${job.company.toLowerCase()}|${job.title.toLowerCase()}`;
      if (seen.has(job.id) || seen.has(key)) continue;
      seen.add(job.id);
      seen.add(key);
      jobs.push(job);
    }
  });

  return { jobs, notes };
}
