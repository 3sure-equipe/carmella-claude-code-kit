import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/server/auth";
import { adminListLooks } from "@/server/catalog";

export const metadata: Metadata = { title: "Looks" };
const LABEL = { draft: "Rascunho", published: "Publicado", archived: "Arquivado" } as const;

export default async function AdminLooks() {
  await requireUser();
  const looks = (await adminListLooks());
  return (
    <>
      <div className="admin-head">
        <div>
          <h1>Looks</h1>
          <p>Conjuntos reais montados pela loja. Aparecem no Lookbook, em “Monte seu look” e em “Combina com” nas peças.</p>
        </div>
        <Link href="/admin/looks/novo" className="btn btn-whats">
          + Novo look
        </Link>
      </div>
      {looks.length ? (
        <div className="list">
          {looks.map((l) => (
            <article key={l.id} className="row">
              <div>
                <p style={{ display: "flex", gap: ".6rem", alignItems: "center" }}>
                  <span className={`status status-${l.status}`}>{LABEL[l.status]}</span>
                  <span className="row-title">{l.title}</span>
                </p>
                <p className="row-meta">
                  <span>{l.products.map((p) => p.name).join(" · ") || "Sem peças"}</span>
                  <span>{l.media ? "Com foto" : "Sem foto"}</span>
                </p>
              </div>
              <div className="row-actions">
                <Link href={`/admin/looks/${l.id}`} className="btn btn-ghost btn-sm">
                  Editar
                </Link>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty" style={{ background: "#fff" }}>
          <h2>Nenhum look ainda</h2>
          <p>Monte um conjunto com peças já cadastradas e uma foto real do look.</p>
          <Link href="/admin/looks/novo" className="btn btn-whats">
            Criar look
          </Link>
        </div>
      )}
    </>
  );
}
