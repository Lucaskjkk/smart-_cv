"use client";

import { FormEvent, useEffect, useState } from "react";
import { EMPTY_PROFILE, type Profile } from "@/lib/types";

function listToText(values: string[]): string {
  return values.join(", ");
}

export default function ProfilePage() {
  const [form, setForm] = useState({
    ...EMPTY_PROFILE,
    skillsText: "",
    rolesText: "",
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/profile")
      .then((response) => response.json())
      .then((data: { profile: Profile | null }) => {
        if (!data.profile) return;
        setForm({
          ...data.profile,
          skillsText: listToText(data.profile.skills),
          rolesText: listToText(data.profile.targetRoles),
        });
      })
      .catch(() => setError("Não foi possível ler o perfil local."));
  }, []);

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function onUpload(file: File | undefined) {
    if (!file) return;
    setError("");
    setMessage("Lendo o arquivo…");
    const body = new FormData();
    body.set("file", file);
    const response = await fetch("/api/resume", { method: "POST", body });
    const data = await response.json();
    if (!response.ok) {
      setMessage("");
      setError(data.error || "Não foi possível ler o arquivo");
      return;
    }
    set("resumeText", data.text);
    setMessage("Currículo lido. Revise o texto antes de salvar.");
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    const response = await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        skills: form.skillsText,
        targetRoles: form.rolesText,
      }),
    });
    const data = await response.json();
    setBusy(false);
    if (!response.ok) {
      setError(data.error || "Não foi possível salvar");
      return;
    }
    setMessage("Perfil salvo só nesta máquina.");
  }

  return (
    <>
      <h1 className="page-title">Seu perfil</h1>
      <p className="lede">
        O LinkedIn entra como link no currículo e na carta. O app não entra na sua conta e não copia dados de outra pessoa.
      </p>
      <form className="card form" onSubmit={onSubmit}>
        <div className="two">
          <label>
            Nome
            <input value={form.name} onChange={(event) => set("name", event.target.value)} required />
          </label>
          <label>
            E-mail
            <input type="email" value={form.email} onChange={(event) => set("email", event.target.value)} required />
          </label>
        </div>
        <div className="two">
          <label>
            Telefone
            <input value={form.phone} onChange={(event) => set("phone", event.target.value)} />
          </label>
          <label>
            Cidade ou país
            <input value={form.location} onChange={(event) => set("location", event.target.value)} placeholder="Brasil" />
          </label>
        </div>
        <label>
          LinkedIn
          <input
            value={form.linkedinUrl}
            onChange={(event) => set("linkedinUrl", event.target.value)}
            placeholder="https://www.linkedin.com/in/seu-perfil"
          />
        </label>
        <label>
          Título profissional
          <input value={form.headline} onChange={(event) => set("headline", event.target.value)} placeholder="Desenvolvedora full-stack" />
        </label>
        <label>
          Cargos que você está buscando
          <input
            value={form.rolesText}
            onChange={(event) => set("rolesText", event.target.value)}
            placeholder="desenvolvedor react, engenheiro de software"
            required
          />
        </label>
        <label>
          Habilidades
          <input
            value={form.skillsText}
            onChange={(event) => set("skillsText", event.target.value)}
            placeholder="react, typescript, node, sql"
          />
        </label>
        <label>
          Resumo
          <textarea value={form.summary} onChange={(event) => set("summary", event.target.value)} />
        </label>
        <label>
          Currículo
          <input type="file" accept=".pdf,.txt,.md,application/pdf,text/plain" onChange={(event) => onUpload(event.target.files?.[0])} />
        </label>
        <label>
          Texto do currículo
          <textarea
            value={form.resumeText}
            onChange={(event) => set("resumeText", event.target.value)}
            placeholder="Cole aqui o currículo ou o texto do LinkedIn"
            required
          />
        </label>
        <div className="two">
          <label>
            Nota mínima para candidatar
            <input
              type="number"
              min={0}
              max={100}
              value={form.minScore}
              onChange={(event) => set("minScore", Number(event.target.value))}
            />
          </label>
          <label>
            Máximo de candidaturas por busca
            <input
              type="number"
              min={1}
              max={15}
              value={form.maxApplications}
              onChange={(event) => set("maxApplications", Number(event.target.value))}
            />
          </label>
        </div>
        <label className="row">
          <input
            type="checkbox"
            checked={form.preferRemote}
            onChange={(event) => set("preferRemote", event.target.checked)}
            style={{ width: "auto" }}
          />
          Preferir vagas remotas
        </label>
        <label className="row">
          <input
            type="checkbox"
            checked={form.autoPrepare}
            onChange={(event) => set("autoPrepare", event.target.checked)}
            style={{ width: "auto" }}
          />
          Depois de buscar, preparar candidaturas das melhores vagas automaticamente
        </label>
        <div className="row">
          <button className="btn" disabled={busy} type="submit">
            {busy ? "Salvando…" : "Salvar perfil"}
          </button>
          {message ? <span className="muted">{message}</span> : null}
          {error ? <span className="error">{error}</span> : null}
        </div>
      </form>
    </>
  );
}
