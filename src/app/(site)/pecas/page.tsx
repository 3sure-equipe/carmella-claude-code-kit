import type { Metadata } from "next";
import Link from "next/link";
import { ProductCard } from "@/components/site/ProductCard";
import { IconWhats } from "@/components/icons";
import { OCCASIONS, STYLES, labelOf } from "@/lib/site-types";
import { waLink } from "@/lib/whatsapp";
import { catalogFacets, listPublishedProducts } from "@/server/catalog";
import { getSettings, pub } from "@/server/settings";

export const metadata: Metadata = {
  title: "Peças",
  description: "Catálogo da Carmella Boutique: vestidos, conjuntos, alfaiataria e peças para cada ocasião. Consulte tamanhos pelo WhatsApp.",
  alternates: { canonical: "/pecas" },
};

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

export default async function CatalogPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const current = {
    categoria: one(sp.categoria),
    tamanho: one(sp.tamanho),
    cor: one(sp.cor),
    ocasiao: one(sp.ocasiao),
    estilo: one(sp.estilo),
    promo: one(sp.promo) === "1" ? "1" : undefined,
  };
  const facets = (await catalogFacets());
  const products = (await listPublishedProducts({
    category: current.categoria,
    size: current.tamanho,
    color: current.cor,
    occasion: current.ocasiao,
    style: current.estilo,
    promo: !!current.promo,
  }));
  const hasFilters = Object.values(current).some(Boolean);
  const s = (await getSettings());
  const whats = waLink(pub(s.whatsapp), "Olá, Carmella! Não encontrei no site o que procuro. Podem me ajudar?");

  const href = (key: keyof typeof current, value?: string) => {
    const next = { ...current, [key]: current[key] === value ? undefined : value };
    const qs = new URLSearchParams(Object.entries(next).filter(([, v]) => v) as [string, string][]).toString();
    return qs ? `/pecas?${qs}` : "/pecas";
  };

  const group = (legend: string, key: keyof typeof current, opts: { value: string; label: string }[]) =>
    opts.length ? (
      <fieldset>
        <legend>{legend}</legend>
        <div className="chips">
          {opts.map((o) => (
            <Link key={o.value} href={href(key, o.value)} className="chip" aria-current={current[key] === o.value ? "true" : undefined} scroll={false}>
              {o.label}
            </Link>
          ))}
        </div>
      </fieldset>
    ) : null;

  const filterUi = (
    <div className="filters">
      {facets.hasPromo ? group("Ofertas", "promo", [{ value: "1", label: "Em promoção" }]) : null}
      {group("Categoria", "categoria", facets.categories.map((c) => ({ value: c.slug, label: c.name })))}
      {group("Ocasião", "ocasiao", facets.occasions.map((v) => ({ value: v, label: labelOf(OCCASIONS, v) })))}
      {group("Estilo", "estilo", facets.styles.map((v) => ({ value: v, label: labelOf(STYLES, v) })))}
      {group("Tamanho", "tamanho", facets.sizes.map((v) => ({ value: v, label: v })))}
      {group("Cor", "cor", facets.colors.map((v) => ({ value: v, label: v })))}
      {hasFilters ? (
        <Link href="/pecas" className="text-link" scroll={false}>
          Limpar filtros
        </Link>
      ) : null}
    </div>
  );

  return (
    <>
      <header className="page-head">
        <div className="wrap">
          <p className="eyebrow">Catálogo</p>
          <h1>
            As peças <em className="display-italic">da casa</em>
          </h1>
          <p className="lede">Uma seleção do que está na loja. Tamanhos e disponibilidade mudam rápido: consulte antes de vir.</p>
        </div>
      </header>
      <div className="wrap catalog-layout">
        {facets.total ? (
          <details className="filters-mobile" open={hasFilters || undefined}>
            <summary className="btn btn-ghost btn-sm">Filtrar peças{hasFilters ? " (ativos)" : ""}</summary>
            <div style={{ marginTop: "1.25rem" }}>{filterUi}</div>
          </details>
        ) : (
          <div />
        )}
        <section aria-label="Resultados">
          {facets.total ? (
            <div className="result-bar" aria-live="polite">
              <span>
                {products.length} {products.length === 1 ? "peça" : "peças"}
              </span>
            </div>
          ) : null}
          {products.length ? (
            <div className="product-grid">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <div className="empty">
              <h2>{facets.total ? "Nenhuma peça com esses filtros" : "O catálogo está sendo montado"}</h2>
              <p>
                {facets.total
                  ? "Tente outra combinação — ou peça ajuda à equipe, que conhece cada arara."
                  : "As primeiras peças chegam ao site em breve. Enquanto isso, a equipe mostra tudo pelo WhatsApp."}
              </p>
              <div className="hero-ctas" style={{ justifyContent: "center" }}>
                {hasFilters ? (
                  <Link href="/pecas" className="btn btn-ghost">
                    Limpar filtros
                  </Link>
                ) : null}
                {whats ? (
                  <a href={whats} className="btn btn-whats" target="_blank" rel="noopener noreferrer">
                    <IconWhats /> Falar com a loja
                  </a>
                ) : null}
              </div>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
