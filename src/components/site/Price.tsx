import { formatBRL, formatPercent } from "@/lib/pricing";
import type { Product } from "@/server/catalog";

export function Price({ product, className = "" }: { product: Pick<Product, "priceCents" | "showPrice" | "promo">; className?: string }) {
  const { promo } = product;
  if (promo) {
    return (
      <p className={`price is-promo ${className}`}>
        <span className="sr-only">Preço promocional:</span>
        <span className="now">{formatBRL(promo.promoCents)}</span>
        <span className="sr-only">Preço anterior:</span>
        <s className="was">{formatBRL(promo.originalCents)}</s>
        <span className="off">−{formatPercent(promo.percent)}</span>
      </p>
    );
  }
  if (product.priceCents != null && product.showPrice) {
    return (
      <p className={`price ${className}`}>
        <span className="now">{formatBRL(product.priceCents)}</span>
      </p>
    );
  }
  return (
    <p className={`price ${className}`}>
      <span className="consult">Preço sob consulta</span>
    </p>
  );
}
