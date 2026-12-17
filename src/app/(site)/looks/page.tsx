import type { Metadata } from "next";
import Link from "next/link";
import { PhotoPlaceholder } from "@/components/PhotoPlaceholder";
import { ResponsiveImage } from "@/components/ResponsiveImage";
import { listPublishedLooks } from "@/server/catalog";

export const metadata: Metadata = {
  title: "Looks",
  description: "Lookbook da Carmella Boutique: combinações montadas pela loja para você provar.",
  alternates: { canonical: "/looks" },
};

export default async function LooksPage() {
  const looks = (await listPublishedLooks());
  return (
    <>
      <header className="page-head">
        <div className="wrap">
          <p className="eyebrow">Lookbook</p>
          <h1>
            Looks <em className="display-italic">montados na loja</em>
          </h1>
          <p className="lede">Combinações reais, com as peças disponíveis no site. Escolha as que quiser provar e mande para a equipe.</p>
        </div>
      </header>
      <div className="wrap section" style={{ paddingTop: "3rem" }}>
        {looks.length ? (
          <div className="look-grid">
            {looks.map((l) => (
              <article key={l.id} className="card">
                <div className="ratio ratio-tall">
                  {l.media ? <ResponsiveImage media={l.media} sizes="(min-width: 760px) 45vw, 100vw" /> : <PhotoPlaceholder title={l.title} hint="Foto do look completo" />}
                </div>
                {l.isDemo ? <span className="badge badge-demo" style={{ justifySelf: "start" }}>Demonstração</span> : null}
                <h2 className="card-title" style={{ fontSize: "var(--step-2)" }}>
                  <Link href={`/looks/${l.slug}`} className="card-link">
                    {l.title}
                  </Link>
                </h2>
                {l.description ? <p className="card-meta">{l.description}</p> : null}
                <p className="card-meta">{l.products.map((p) => p.name).join(" · ")}</p>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty">
            <h2>O lookbook está em produção</h2>
            <p>Em breve, combinações montadas pela equipe aparecem aqui. Enquanto isso, descubra peças pela ocasião.</p>
            <Link href="/curadoria" className="btn">
              Descubra seu look
            </Link>
          </div>
        )}
      </div>
    </>
  );
}
