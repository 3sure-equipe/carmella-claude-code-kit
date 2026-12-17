"use client";

import { useActionState } from "react";
import { deleteCategoryAction, saveCategoryAction, type FormState } from "@/server/actions/products";
import { ConfirmButton } from "./ConfirmButton";

function CategoryRow({ c }: { c: { id: number; name: string; sort: number; count: number } }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveCategoryAction, {});
  return (
    <form action={action} className="row">
      <input type="hidden" name="id" value={c.id} />
      <div className="grid-2" style={{ gridTemplateColumns: "2fr 1fr" }}>
        <input name="name" className="input" defaultValue={c.name} aria-label="Nome da categoria" maxLength={60} />
        <input name="sort" type="number" className="input" defaultValue={c.sort} aria-label="Ordem" />
      </div>
      <div className="row-actions">
        <span className="note">{c.count} peça(s)</span>
        <button className="btn btn-ghost btn-sm" disabled={pending}>
          Salvar
        </button>
        <ConfirmButton
          label="Excluir"
          title={`Excluir “${c.name}”?`}
          body="As peças desta categoria ficam sem categoria (não são apagadas)."
          confirmLabel="Excluir categoria"
          danger
          onConfirm={() => deleteCategoryAction(c.id)}
        />
        {state.error ? <span className="error">{state.error}</span> : state.ok ? <span className="note">✓ Salva</span> : null}
      </div>
    </form>
  );
}

export function CategoryManager({ categories }: { categories: { id: number; name: string; sort: number; count: number }[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveCategoryAction, {});
  return (
    <div style={{ display: "grid", gap: "1.5rem" }}>
      <form action={action} className="panel">
        <h2>Nova categoria</h2>
        <div style={{ display: "flex", gap: ".75rem", flexWrap: "wrap", alignItems: "end" }}>
          <div className="field" style={{ flex: "1 1 240px" }}>
            <label htmlFor="new-cat">Nome</label>
            <input id="new-cat" name="name" className="input" maxLength={60} placeholder="Ex.: Vestidos" key={state.ok ?? "x"} />
          </div>
          <button className="btn btn-whats" disabled={pending}>
            Adicionar
          </button>
        </div>
        {state.error ? <p className="error">{state.error}</p> : null}
      </form>
      <div className="list">
        {categories.map((c) => (
          <CategoryRow key={`${c.id}-${c.name}-${c.sort}`} c={c} />
        ))}
      </div>
    </div>
  );
}
