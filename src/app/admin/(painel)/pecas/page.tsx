import type { Metadata } from "next";
import Link from "next/link";
import { ProductStatusButtons } from "@/components/admin/ProductStatusButtons";
import { formatBRL } from "@/lib/pricing";
import { requireUser } from "@/server/auth";
import { adminListProducts } from "@/server/catalog";
import { mediaUrl } from "@/server/media-url";

export const metadata: Metadata = { title: "Peças" };

const LABEL = { draft: "Rascunho", published: "Publicada", archived: "Arquivada" } as const;

export default async function AdminProducts({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().toLowerCase();
  const all = (await adminListProducts());
  const list = q ? all.filter((p) => `${p.name} ${p.ref} ${p.category?.name ?? ""}`.toLowerCase().includes(q)) : all;
  return (
    <>
      <div className="admin-head">
        <div>
          <h1>Peças</h1>
          <p>{all.filter((p) => p.status === "published").length} publicadas · {all.filter((p) => p.status === "draft").length} rascunhos</p>
        </div>
        <Link href="/admin/pecas/nova" className="btn btn-whats">
          + Cadastrar peça
        </Link>
      </div>
      <form className="field" style={{ maxWidth: 420, marginBottom: "1.5rem" }} role="search">
        <label htmlFor="q">Buscar</label>
        <input id="q" name="q" type="search" className="input" defaultValue={sp.q} placeholder="Nome, referência ou categoria" />
      </form>
      {list.length ? (
        <div className="list">
          {list.map((p) => (
            <article key={p.id} className="row">
              <div className="row-thumb">
                <div className="ratio ratio-portrait" style={{ width: 56 }}>
                  {p.images[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={mediaUrl(p.images[0], 480)} alt="" />
                  ) : (
                    <div className="ph" aria-hidden="true" />
                  )}
                </div>
                <div>
                  <p style={{ display: "flex", gap: ".6rem", alignItems: "center", flexWrap: "wrap" }}>
                    <span className={`status status-${p.status}`}>{LABEL[p.status]}</span>
                    <span className="row-title">{p.name}</span>
                    {p.isDemo ? <span className="badge badge-demo">Demonstração</span> : null}
                  </p>
                  <p className="row-meta">
                    <span>{p.ref}</span>
                    {p.category ? <span>{p.category.name}</span> : null}
                    <span>{p.priceCents != null ? formatBRL(p.priceCents) : "Sob consulta"}</span>
                    {p.promo ? <span style={{ color: "var(--ember)" }}>Em promoção: {formatBRL(p.promo.promoCents)}</span> : null}
                    <span>{p.images.length} foto(s)</span>
                  </p>
                </div>
              </div>
              <div className="row-actions">
                <Link href={`/admin/pecas/${p.id}`} className="btn btn-ghost btn-sm">
                  Editar
                </Link>
                {p.status === "published" ? (
                  <Link href={`/pecas/${p.slug}`} target="_blank" className="btn btn-ghost btn-sm">
                    Ver no site ↗
                  </Link>
                ) : null}
                <ProductStatusButtons id={p.id} status={p.status} />
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty" style={{ background: "#fff" }}>
          <h2>{q ? "Nenhuma peça encontrada" : "Nenhuma peça cadastrada"}</h2>
          <p>Cadastre a primeira peça com fotos, preço e tamanhos. Ela pode ficar em rascunho até você publicar.</p>
          <Link href="/admin/pecas/nova" className="btn btn-whats">
            Cadastrar peça
          </Link>
        </div>
      )}
    </>
  );
}
