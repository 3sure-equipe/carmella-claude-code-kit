"use client";

import { useActionState } from "react";
import { updateMediaAction, type SettingsState } from "@/server/actions/settings";

export function MediaMetaForm({ m }: { m: { id: number; alt: string; source: string; license: string } }) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(updateMediaAction, {});
  return (
    <form action={action} style={{ display: "grid", gap: ".5rem" }}>
      <input type="hidden" name="id" value={m.id} />
      <input name="alt" className="input" defaultValue={m.alt} aria-label="Descrição (texto alternativo)" placeholder="Descrição da foto" />
      <input name="source" className="input" defaultValue={m.source} aria-label="Origem / fotógrafo" placeholder="Origem / fotógrafo" />
      <input name="license" className="input" defaultValue={m.license} aria-label="Autorização de uso" placeholder="Autorização de uso" />
      <div style={{ display: "flex", gap: ".5rem", alignItems: "center" }}>
        <button className="btn btn-ghost btn-sm" disabled={pending}>
          Salvar
        </button>
        {state.ok ? <span className="note">✓ Salvo</span> : null}
        {state.error ? <span className="error">{state.error}</span> : null}
      </div>
    </form>
  );
}
