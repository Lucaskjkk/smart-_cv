"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Job } from "@/lib/types";

export default function JobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [notes, setNotes] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/jobs")
      .then((response) => response.json())
      .then((data: { jobs: Job[]; lastSyncNotes: string[] }) => {
        setJobs(data.jobs);
        setNotes(data.lastSyncNotes ?? []);
      })
      .catch(() => setError("Não foi possível ler as vagas locais."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <h1 className="page-title">Vagas</h1>
      <p className="lede">
        A lista é montada sozinha a partir de Remotive, Remote OK, Jobicy e Arbeitnow. Cada vaga aponta para o anúncio original.
      </p>
      {error ? <p className="error">{error}</p> : null}
      {notes.length > 0 ? <p className="muted">{notes.join(" · ")}</p> : null}
      {jobs.length > 60 ? <p className="muted">Mostrando as 60 vagas com maior nota, de {jobs.length} cadastradas.</p> : null}
      <div className="stack">
        {loading ? (
          <div className="empty">Carregando vagas desta máquina…</div>
        ) : jobs.length === 0 ? (
          <div className="empty">Nenhuma vaga cadastrada ainda. Use “Buscar vagas agora” no início.</div>
        ) : (
          jobs.slice(0, 60).map((job) => (
            <article className="job" key={job.id}>
              <div className="row">
                <h3>
                  <Link href={`/vagas/${encodeURIComponent(job.id)}`}>{job.title}</Link>
                </h3>
                <span className="score">{job.score}</span>
              </div>
              <div className="meta">
                {job.company} · {job.location} · {job.remote ? "Remoto" : "Presencial ou híbrido"} · {job.sourceName}
                {job.salary ? ` · ${job.salary}` : ""}
              </div>
              <div className="chips">
                {job.matchedSkills.slice(0, 6).map((skill) => (
                  <span className="chip" key={skill}>{skill}</span>
                ))}
              </div>
            </article>
          ))
        )}
      </div>
    </>
  );
}
