"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { Job } from "@/lib/types";

export default function JobDetailPage() {
  const params = useParams<{ id: string }>();
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const id = decodeURIComponent(params.id);
    fetch("/api/jobs")
      .then((response) => response.json())
      .then((data: { jobs: Job[] }) => {
        const found = data.jobs.find((item) => item.id === id) ?? null;
        setJob(found);
        if (!found) setError("Vaga não encontrada nesta máquina.");
      })
      .catch(() => setError("Não foi possível abrir a vaga."));
  }, [params.id]);

  if (error) return <p className="error">{error}</p>;
  if (!job) return <div className="empty">Abrindo a vaga…</div>;

  return (
    <article className="card stack">
      <div className="row">
        <h1 className="page-title">{job.title}</h1>
        <span className="score">{job.score}</span>
      </div>
      <p className="meta">
        {job.company} · {job.location} · fonte{" "}
        <a href={job.url} target="_blank" rel="noreferrer">
          {job.sourceName}
        </a>
      </p>
      <div className="chips">
        {job.reasons.map((reason) => (
          <span className="chip" key={reason}>{reason}</span>
        ))}
      </div>
      {job.applyEmail ? <p className="notice">Esta vaga publica o e-mail {job.applyEmail}.</p> : null}
      <div className="pre">{job.description}</div>
      <a className="btn" href={job.url} target="_blank" rel="noreferrer">
        Abrir anúncio original
      </a>
    </article>
  );
}
