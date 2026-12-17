"use client";

import Link from "next/link";
import { useActionState } from "react";
import { OCCASIONS, STYLES } from "@/lib/site-types";
import { saveProductAction, type FormState } from "@/server/actions/products";
import { ImageField, type ExistingImage } from "./ImageField";

export type ProductFormValues = {
  id: number | null;
  name: string;
  description: string;
  categoryId: number | null;
  price: string;
  showPrice: boolean;
  colors: string;
  sizes: string;
  occasions: string[];
  styles: string[];
  isNew: boolean;
  isFeatured: boolean;
  status: string;
  sort: number;
  images: ExistingImage[];
};

export function ProductForm({ v, categories }: { v: ProductFormValues; categories: { id: number; name: string }[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProductAction, {});
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action}>
      {v.id ? <input type="hidden" name="id" value={v.id} /> : null}
      {state.error ? (
        <div className="alert alert-error" role="alert" style={{ marginBottom: "1.5rem" }}>
          {state.error}
        </div>
      ) : null}
      <section className="panel">
        <h2>Informações</h2>
        <div className="field">
          <label htmlFor="name">Nome da peça *</label>
          <input id="name" name="name" className="input" defaultValue={v.name} maxLength={120} required aria-invalid={!!fe.name} />
          {fe.name ? <p className="error">{fe.name}</p> : null}
        </div>
        <div className="grid-2">
          <div className="field">
            <label htmlFor="categoryId">Categoria</label>
            <select id="categoryId" name="categoryId" className="select" defaultValue={v.categoryId ?? ""}>
              <option value="">Sem categoria</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <p className="hint">
              <Link href="/admin/categorias">Gerenciar categorias</Link>
            </p>
          </div>
          <div className="field">
            <label htmlFor="status">Situação</label>
            <select id="status" name="status" className="select" defaultValue={v.status}>
              <option value="draft">Rascunho (não aparece no site)</option>
              <option value="published">Publicada no site</option>
              <option value="archived">Arquivada (vendida/fora de linha)</option>
            </select>
          </div>
        </div>
        <div className="field">
          <label htmlFor="description">Descrição</label>
          <textarea id="description" name="description" className="textarea" defaultValue={v.description} maxLength={3000} />
          <p className="hint">Tecido, caimento, como usar. Só o que for confirmado pela loja.</p>
        </div>
      </section>

      <section className="panel">
        <h2>Preço</h2>
        <div className="grid-2">
          <div className="field">
            <label htmlFor="price">Preço (R$)</label>
            <div className="input-affix">
              <span>R$</span>
              <input id="price" name="price" className="input" inputMode="decimal" defaultValue={v.price} placeholder="299,90" aria-invalid={!!fe.price} />
            </div>
            {fe.price ? <p className="error">{fe.price}</p> : <p className="hint">Deixe em branco para “preço sob consulta”.</p>}
          </div>
          <label className="check-row" style={{ alignSelf: "center" }}>
            <input type="checkbox" name="showPrice" defaultChecked={v.showPrice} />
            <span>Mostrar o preço no site</span>
          </label>
        </div>
      </section>

      <section className="panel">
        <h2>
          Tamanhos e cores<small>Separe por vírgula. Os filtros do site só mostram o que estiver cadastrado aqui.</small>
        </h2>
        <div className="grid-2">
          <div className="field">
            <label htmlFor="sizes">Tamanhos</label>
            <input id="sizes" name="sizes" className="input" defaultValue={v.sizes} placeholder="P, M, G" />
          </div>
          <div className="field">
            <label htmlFor="colors">Cores</label>
            <input id="colors" name="colors" className="input" defaultValue={v.colors} placeholder="Off-white, Verde-oliva" />
          </div>
        </div>
      </section>

      <section className="panel">
        <h2>
          Curadoria<small>Usado em “Descubra seu look”. Marque só o que fizer sentido.</small>
        </h2>
        <div className="grid-2">
          <fieldset style={{ border: 0, padding: 0, margin: 0, display: "grid", gap: ".5rem" }}>
            <legend style={{ fontWeight: 600, marginBottom: ".5rem" }}>Ocasiões</legend>
            {OCCASIONS.map((o) => (
              <label key={o.value} className="check-row">
                <input type="checkbox" name="occasions" value={o.value} defaultChecked={v.occasions.includes(o.value)} />
                <span>{o.label}</span>
              </label>
            ))}
          </fieldset>
          <fieldset style={{ border: 0, padding: 0, margin: 0, display: "grid", gap: ".5rem" }}>
            <legend style={{ fontWeight: 600, marginBottom: ".5rem" }}>Estilos</legend>
            {STYLES.map((o) => (
              <label key={o.value} className="check-row">
                <input type="checkbox" name="styles" value={o.value} defaultChecked={v.styles.includes(o.value)} />
                <span>{o.label}</span>
              </label>
            ))}
          </fieldset>
        </div>
        <div className="grid-2">
          <label className="check-row">
            <input type="checkbox" name="isNew" defaultChecked={v.isNew} />
            <span>Etiqueta “Novidade”</span>
          </label>
          <label className="check-row">
            <input type="checkbox" name="isFeatured" defaultChecked={v.isFeatured} />
            <span>Destaque na página inicial</span>
          </label>
        </div>
        <div className="field" style={{ maxWidth: 200 }}>
          <label htmlFor="sort">Ordem de exibição</label>
          <input id="sort" name="sort" type="number" className="input" defaultValue={v.sort} />
          <p className="hint">Menor aparece primeiro.</p>
        </div>
      </section>

      <section className="panel">
        <h2>Fotos</h2>
        <ImageField existing={v.images} />
      </section>

      <div className="sticky-actions">
        <Link href="/admin/pecas" className="btn btn-ghost">
          Voltar
        </Link>
        <button className="btn btn-whats" disabled={pending}>
          {pending ? "Salvando…" : "Salvar peça"}
        </button>
      </div>
    </form>
  );
}
