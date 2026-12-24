"use client";

import { useEffect, useState } from "react";
import type { Application } from "@/lib/types";

const LABELS: Record<Application["status"], string> = {
  prepared: "Preparada",
  sent: "Enviada",
  opened: "Link aberto",
  skipped: "Ignorada",
};

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    const response = await fetch("/api/applications");
    const data = await response.json();
    setApplications(data.applications ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load().catch(() => {
      setError("Não foi possível ler as candidaturas.");
      setLoading(false);
    });
  }, []);

  async function mark(id: string, status: Application["status"]) {
    const response = await fetch("/api/applications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "Não foi possível atualizar");
      return;
    }
    setApplications(data.applications);
  }

  async function copy(text: string) {
    await navigator.clipboard.writeText(text);
  }

  return (
    <>
      <h1 className="page-title">Candidaturas</h1>
      <p className="lede">
        Cada item já traz currículo adaptado e carta. Se a vaga tiver e-mail e o seu SMTP estiver no ambiente, o envio sai daqui.
        Nos outros casos, abra o anúncio oficial e conclua a candidatura com o texto pronto.
      </p>
      {error ? <p className="error">{error}</p> : null}
      <div className="stack">
        {loading ? (
          <div className="empty">Carregando candidaturas…</div>
        ) : applications.length === 0 ? (
          <div className="empty">Nenhuma candidatura ainda. Busque vagas ou use “Candidatar nas melhores”.</div>
        ) : (
          applications.map((item) => (
            <article className="card stack" key={item.id}>
              <div className="row">
                <h3>{item.jobTitle}</h3>
                <span className="chip">{LABELS[item.status]}</span>
              </div>
              <div className="meta">
                {item.company} · {item.sourceName}
              </div>
              <p className="muted">{item.note}</p>
              <div className="row">
                <a
                  className="btn"
                  href={item.jobUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => mark(item.id, item.status === "sent" ? "sent" : "opened")}
                >
                  Abrir vaga oficial
                </a>
                <button className="btn secondary" type="button" onClick={() => copy(`${item.coverLetter}\n\n${item.tailoredResume}`)}>
                  Copiar carta e currículo
                </button>
                <button className="btn secondary" type="button" onClick={() => mark(item.id, "skipped")}>
                  Ignorar
                </button>
              </div>
              <details>
                <summary>Ver carta</summary>
                <div className="pre">{item.coverLetter}</div>
              </details>
              <details>
                <summary>Ver currículo adaptado</summary>
                <div className="pre">{item.tailoredResume}</div>
              </details>
            </article>
          ))
        )}
      </div>
    </>
  );
}
