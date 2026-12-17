import type { Metadata } from "next";
import { FavoritesView } from "@/components/site/FavoritesView";
import { ProductCard } from "@/components/site/ProductCard";
import { listPublishedProducts } from "@/server/catalog";
import { getSettings, pub } from "@/server/settings";

export const metadata: Metadata = { title: "Favoritos", robots: { index: false } };

export default async function FavoritesPage() {
  const products = (await listPublishedProducts());
  const s = (await getSettings());
  return (
    <>
      <header className="page-head">
        <div className="wrap">
          <p className="eyebrow">Sua seleção</p>
          <h1>
            Favoritos <em className="display-italic">para provar</em>
          </h1>
          <p className="lede">Guarde as peças que gostou e leve a lista na visita — ou envie para a equipe separar.</p>
        </div>
      </header>
      <div className="wrap section" style={{ paddingTop: "2.5rem" }}>
        <FavoritesView
          whatsapp={pub(s.whatsapp)}
          all={products.map((p) => ({ slug: p.slug, name: p.name, ref: p.ref, card: <ProductCard product={p} /> }))}
        />
      </div>
    </>
  );
}
