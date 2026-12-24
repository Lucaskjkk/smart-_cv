"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Job } from "@/lib/types";

type Status = {
  profileReady: boolean;
  profileName: string;
  jobCount: number;
  bestCount: number;
  applicationCount: number;
  sentCount: number;
  lastSyncAt: string | null;
  lastSyncNotes: string[];
  smtpConfigured: boolean;
  modelConfigured: boolean;
  modelName: string;
  topJobs: Job[];
};

export default function HomePage() {
  const [status, setStatus] = useState<Status | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const response = await fetch("/api/status");
    setStatus(await response.json());
  }

  useEffect(() => {
    load().catch(() => setError("Não foi possível ler o estado local."));
  }, []);

  async function run(path: string, label: string) {
    setBusy(label);
    setError("");
    try {
      const response = await fetch(path, { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Falha na operação");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha na operação");
    } finally {
      setBusy("");
    }
  }

  return (
    <>
      <section className="hero">
        <h1>As melhores vagas, com o seu currículo pronto.</h1>
        <p className="lede">
          Você informa o LinkedIn, os cargos e o currículo. O Smart CV cadastra as vagas sozinho,
          separa as que combinam com você e prepara a candidatura. Nada disso vai para o repositório.
        </p>
        <div className="row">
          <button className="btn" disabled={Boolean(busy)} onClick={() => run("/api/jobs/sync", "Buscando vagas…")}>
            {busy || "Buscar vagas agora"}
          </button>
          <button
            className="btn secondary"
            disabled={Boolean(busy)}
            onClick={() => run("/api/applications/run", "Preparando candidaturas…")}
          >
            Candidatar nas melhores
          </button>
          <Link className="btn secondary" href="/perfil">
            Editar perfil
          </Link>
        </div>
      </section>

      {error ? <p className="error">{error}</p> : null}

      {!status ? (
        <div className="empty">Carregando o que está salvo nesta máquina…</div>
      ) : (
        <>
          {!status.profileReady ? (
            <p className="notice">
              Comece pelo perfil: nome, e-mail, LinkedIn, cargos buscados e currículo. Sem isso o app não ranqueia nem candidata.
            </p>
          ) : (
            <p className="muted">Perfil ativo: {status.profileName}. Os dados ficam em <code>data/store.json</code>, fora do git.</p>
          )}

          <section className="grid">
            <article className="card stat">
              <span className="muted">Vagas cadastradas</span>
              <b>{status.jobCount}</b>
            </article>
            <article className="card stat">
              <span className="muted">Acima da nota mínima</span>
              <b>{status.bestCount}</b>
            </article>
            <article className="card stat">
              <span className="muted">Candidaturas</span>
              <b>{status.applicationCount}</b>
            </article>
            <article className="card stat">
              <span className="muted">Enviadas por e-mail</span>
              <b>{status.sentCount}</b>
            </article>
          </section>

          <section className="stack">
            <div className="row">
              <h2 className="page-title">Melhores agora</h2>
              <Link href="/vagas">Ver todas</Link>
            </div>
            {status.topJobs.length === 0 ? (
              <div className="empty">Ainda não há vagas. Clique em buscar para o cadastro automático.</div>
            ) : (
              status.topJobs.map((job) => (
                <article className="job" key={job.id}>
                  <div className="row">
                    <h3>{job.title}</h3>
                    <span className="score">{job.score}</span>
                  </div>
                  <div className="meta">
                    {job.company} · {job.location} · {job.sourceName}
                  </div>
                  <div className="chips">
                    {job.reasons.slice(0, 2).map((reason) => (
                      <span className="chip" key={reason}>{reason}</span>
                    ))}
                  </div>
                </article>
              ))
            )}
          </section>

          {status.lastSyncNotes.length > 0 ? (
            <p className="muted">Última busca: {status.lastSyncNotes.join(" · ")}</p>
          ) : null}
          <p className="muted">
            {status.modelConfigured
              ? `Agentes ativos com ${status.modelName}: revisam a vaga, adaptam o currículo e decidem o envio.`
              : "Sem OPENAI_API_KEY, o currículo e a carta saem do modelo local. Os agentes de LLM ficam desligados."}
          </p>
          <p className="muted">
            {status.smtpConfigured
              ? "SMTP configurado: o agente de envio pode mandar o currículo quando a vaga publica um e-mail."
              : "Sem SMTP, o agente de envio prepara a candidatura e deixa o link oficial."}
          </p>
        </>
      )}
    </>
  );
}
