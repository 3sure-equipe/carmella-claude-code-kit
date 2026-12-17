"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { deleteLookAction, saveLookAction, type FormState } from "@/server/actions/products";
import { ConfirmButton } from "./ConfirmButton";
import { ImageField, type ExistingImage } from "./ImageField";
import type { PickableProduct } from "./PromotionForm";

export function LookForm({
  v,
  products,
}: {
  v: { id: number | null; title: string; description: string; status: string; sort: number; productIds: number[]; photo: ExistingImage | null };
  products: PickableProduct[];
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveLookAction, {});
  const [picked, setPicked] = useState<number[]>(v.productIds);
  const [q, setQ] = useState("");
  const filtered = products.filter((p) => !q || `${p.name} ${p.ref}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <form action={action}>
      {v.id ? <input type="hidden" name="id" value={v.id} /> : null}
      {state.error ? (
        <div className="alert alert-error" role="alert" style={{ marginBottom: "1.5rem" }}>
          {state.error}
        </div>
      ) : null}
      <section className="panel">
        <h2>Look</h2>
        <div className="field">
          <label htmlFor="title">Nome do look *</label>
          <input id="title" name="title" className="input" defaultValue={v.title} maxLength={100} placeholder="Ex.: Almoço de domingo" />
        </div>
        <div className="field">
          <label htmlFor="description">Texto curto</label>
          <textarea id="description" name="description" className="textarea" defaultValue={v.description} maxLength={500} />
        </div>
        <div className="grid-2">
          <div className="field">
            <label htmlFor="status">Situação</label>
            <select id="status" name="status" className="select" defaultValue={v.status}>
              <option value="draft">Rascunho</option>
              <option value="published">Publicado</option>
              <option value="archived">Arquivado</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="sort">Ordem</label>
            <input id="sort" name="sort" type="number" className="input" defaultValue={v.sort} />
          </div>
        </div>
      </section>
      <section className="panel">
        <h2>
          Foto do look<small>Foto real do conjunto, feita pela loja.</small>
        </h2>
        {v.photo ? <input type="hidden" name="mediaId" value={v.photo.id} /> : null}
        {v.photo ? (
          <label className="check-row">
            <input type="checkbox" name="removePhoto" /> <span>Remover a foto atual</span>
          </label>
        ) : null}
        {v.photo ? (
          <div className="ratio ratio-portrait" style={{ width: 140 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={v.photo.url} alt={v.photo.alt} />
          </div>
        ) : null}
        <ImageField multiple={false} label={v.photo ? "Trocar foto" : "Foto"} />
      </section>
      <section className="panel">
        <h2>
          Peças do look<small>Selecione as peças na ordem em que devem aparecer ({picked.length} selecionadas).</small>
        </h2>
        {picked.map((id) => (
          <input key={id} type="hidden" name="productIds" value={id} />
        ))}
        <input className="input" type="search" placeholder="Buscar peça" aria-label="Buscar peça" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="picker">
          {filtered.map((p) => (
            <label key={p.id}>
              <input
                type="checkbox"
                checked={picked.includes(p.id)}
                onChange={() => setPicked((xs) => (xs.includes(p.id) ? xs.filter((x) => x !== p.id) : [...xs, p.id]))}
              />
              {p.thumb ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.thumb} alt="" width={44} height={55} style={{ objectFit: "cover", width: 44, height: 55 }} />
              ) : (
                <span className="ph" style={{ width: 44, height: 55, padding: 0 }} aria-hidden="true" />
              )}
              <span>
                <strong>{p.name}</strong>
                <br />
                <span className="note">{p.ref}{p.status !== "published" ? " · não publicada" : ""}</span>
              </span>
              <span className="note">{picked.includes(p.id) ? `#${picked.indexOf(p.id) + 1}` : ""}</span>
            </label>
          ))}
        </div>
      </section>
      <div className="sticky-actions">
        {v.id ? (
          <ConfirmButton
            label="Apagar look"
            title="Apagar este look?"
            body="O look sai do site. As peças continuam cadastradas."
            confirmLabel="Apagar"
            danger
            className="btn btn-ghost"
            onConfirm={() => deleteLookAction(v.id!)}
          />
        ) : null}
        <Link href="/admin/looks" className="btn btn-ghost">
          Voltar
        </Link>
        <button className="btn btn-whats" disabled={pending}>
          {pending ? "Salvando…" : "Salvar look"}
        </button>
      </div>
    </form>
  );
}
