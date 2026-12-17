"use client";

import { useActionState } from "react";
import type { SiteSettings } from "@/lib/site-types";
import { saveSettingsAction, type SettingsState } from "@/server/actions/settings";
import { ImageField, type ExistingImage } from "./ImageField";

const FIELDS: { key: "whatsapp" | "phone" | "email" | "address" | "hours" | "instagram" | "shipping"; label: string; multiline?: boolean; hint?: string }[] = [
  { key: "whatsapp", label: "WhatsApp de atendimento", hint: "Só dígitos, com 55 + DDD. Usado em todos os botões." },
  { key: "phone", label: "Telefone (como deve aparecer)" },
  { key: "email", label: "E-mail" },
  { key: "address", label: "Endereço", multiline: true },
  { key: "hours", label: "Horário de funcionamento", multiline: true, hint: "Uma linha por período." },
  { key: "instagram", label: "Instagram (endereço completo)" },
  { key: "shipping", label: "Envios", hint: "Ex.: Enviamos para todo o Brasil." },
];

export function SettingsForm({
  s,
  images,
}: {
  s: SiteSettings;
  images: { hero: ExistingImage[]; logo: ExistingImage[]; about: ExistingImage[]; store: ExistingImage[] };
}) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(saveSettingsAction, {});
  return (
    <form action={action}>
      {state.error ? (
        <div className="alert alert-error" role="alert" style={{ marginBottom: "1.5rem" }}>
          {state.error}
        </div>
      ) : null}
      {state.ok ? (
        <div className="alert alert-ok" role="status" style={{ marginBottom: "1.5rem" }}>
          Dados salvos. O site já foi atualizado.
        </div>
      ) : null}

      <section className="panel">
        <h2>
          Contato e endereço<small>Só aparecem no site os campos marcados como “Confirmado”.</small>
        </h2>
        {FIELDS.map((fd) => {
          const f = s[fd.key];
          return (
            <div key={fd.key} className="field" style={{ paddingBottom: "1rem", borderBottom: "1px solid var(--line)" }}>
              <label htmlFor={`${fd.key}.value`}>{fd.label}</label>
              {fd.multiline ? (
                <textarea id={`${fd.key}.value`} name={`${fd.key}.value`} className="textarea" style={{ minHeight: 80 }} defaultValue={f.value} />
              ) : (
                <input id={`${fd.key}.value`} name={`${fd.key}.value`} className="input" defaultValue={f.value} />
              )}
              {fd.hint ? <p className="hint">{fd.hint}</p> : null}
              <label className="check-row">
                <input type="checkbox" name={`${fd.key}.verified`} defaultChecked={f.verified} />
                <span>
                  <strong>Confirmado — pode aparecer no site</strong>
                  {f.source ? (
                    <>
                      <br />
                      <span className="note">Origem da informação: {f.source}</span>
                    </>
                  ) : null}
                </span>
              </label>
            </div>
          );
        })}
      </section>

      <section className="panel">
        <h2>Página inicial</h2>
        <div className="grid-2">
          <div className="field">
            <label htmlFor="storeName">Nome da loja</label>
            <input id="storeName" name="storeName" className="input" defaultValue={s.storeName} />
          </div>
          <div className="field">
            <label htmlFor="tagline">Frase da marca</label>
            <input id="tagline" name="tagline" className="input" defaultValue={s.tagline} />
          </div>
        </div>
        <div className="field">
          <label htmlFor="heroTitle">Título de abertura</label>
          <input id="heroTitle" name="heroTitle" className="input" defaultValue={s.heroTitle} maxLength={120} />
        </div>
        <div className="field">
          <label htmlFor="heroSubtitle">Texto de abertura</label>
          <input id="heroSubtitle" name="heroSubtitle" className="input" defaultValue={s.heroSubtitle} maxLength={220} />
        </div>
        <ImageField existing={images.hero} field="heroImage" keepName="heroKeep" multiple={false} label="Foto de abertura (vertical, alta resolução)" />
        <ImageField existing={images.logo} field="logoImage" keepName="logoKeep" multiple={false} label="Logotipo oficial (PNG transparente)" />
      </section>

      <section className="panel">
        <h2>
          A Carmella (história)<small>O texto só vai ao ar quando marcado como aprovado.</small>
        </h2>
        <div className="field">
          <label htmlFor="aboutTitle">Título</label>
          <input id="aboutTitle" name="aboutTitle" className="input" defaultValue={s.aboutTitle} />
        </div>
        <div className="field">
          <label htmlFor="aboutBody">Texto</label>
          <textarea id="aboutBody" name="aboutBody" className="textarea" style={{ minHeight: 260 }} defaultValue={s.aboutBody} />
          <p className="hint">Separe os parágrafos com uma linha em branco. Remova a linha “RASCUNHO” antes de aprovar.</p>
        </div>
        <label className="check-row">
          <input type="checkbox" name="aboutApproved" defaultChecked={s.aboutApproved} />
          <span>
            <strong>Texto aprovado pela Carmella — publicar</strong>
          </span>
        </label>
        <ImageField existing={images.about} field="aboutImages" keepName="aboutKeep" label="Fotos da história (retrato, equipe)" />
      </section>

      <section className="panel">
        <h2>Fotos do espaço</h2>
        <ImageField existing={images.store} field="storeImages" keepName="storeKeep" label="Fachada, interior e detalhes (a primeira vira destaque)" />
      </section>

      <div className="sticky-actions">
        <button className="btn btn-whats" disabled={pending}>
          {pending ? "Salvando…" : "Salvar dados da loja"}
        </button>
      </div>
    </form>
  );
}
