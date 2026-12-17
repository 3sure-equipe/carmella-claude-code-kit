import type { Metadata } from "next";
import Link from "next/link";
import { IconWhats } from "@/components/icons";
import { ProductCard } from "@/components/site/ProductCard";
import { formatDay } from "@/lib/time";
import { waLink } from "@/lib/whatsapp";
import { getProductsByIds } from "@/server/catalog";
import { listActivePromotionsPublic } from "@/server/promotions";
import { getSettings, pub } from "@/server/settings";

export const metadata: Metadata = {
  title: "Promoções",
  description: "Promoções em vigor na Carmella Boutique, com preço anterior, preço especial e condições.",
  alternates: { canonical: "/promocoes" },
};

export default function PromotionsPage() {
  const promos = listActivePromotionsPublic();
  const s = getSettings();
  const whats = waLink(pub(s.whatsapp), "Olá, Carmella! Gostaria de ser avisada sobre as próximas promoções.");

  return (
    <>
      <header className="page-head">
        <div className="wrap">
          <p className="eyebrow" style={{ color: "var(--ember)" }}>
            Promoções
          </p>
          <h1>
            Condições <em className="display-italic">especiais</em>
          </h1>
          <p className="lede">
            Preços válidos no período indicado em cada promoção, enquanto houver a peça. Confirme tamanho e disponibilidade pelo WhatsApp.
          </p>
        </div>
      </header>
      <div className="wrap">
        {promos.length ? (
          <div className="promo-list">
            {promos.map((promo) => {
              const products = getProductsByIds(promo.items.map((i) => i.productId)).filter((p) => p.promo?.promotionId === promo.id);
              if (!products.length) return null;
              const maxOff = Math.max(...promo.items.map((i) => i.percent));
              return (
                <section key={promo.id} aria-labelledby={`promo-${promo.id}`}>
                  <div className="promo-block-head">
                    {promo.showReason ? <p className="eyebrow">{promo.reasonLabel}</p> : null}
                    <h2 id={`promo-${promo.id}`}>{promo.title}</h2>
                    <p className="meta">
                      <span>
                        {promo.discountType === "percent"
                          ? `${promo.percent?.toLocaleString("pt-BR")}% de desconto`
                          : `Até ${Math.round(maxOff)}% de desconto`}
                      </span>
                      <span>Até {formatDay(promo.endsAt)}</span>
                      <span>
                        {products.length} {products.length === 1 ? "peça" : "peças"}
                      </span>
                    </p>
                    {promo.conditions ? <p style={{ maxWidth: "60ch" }}>{promo.conditions}</p> : null}
                  </div>
                  <div className="product-grid cols-4">
                    {products.map((p) => (
                      <ProductCard key={p.id} product={p} />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        ) : (
          <div className="empty" style={{ marginBlock: "3rem" }}>
            <h2>Nenhuma promoção no ar agora</h2>
            <p>As condições especiais aparecem aqui assim que a loja publicar. Enquanto isso, vale conhecer as novidades.</p>
            <div className="hero-ctas" style={{ justifyContent: "center" }}>
              <Link href="/pecas" className="btn">
                Ver as peças
              </Link>
              {whats ? (
                <a href={whats} className="btn btn-ghost" target="_blank" rel="noopener noreferrer">
                  <IconWhats /> Quero ser avisada
                </a>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
