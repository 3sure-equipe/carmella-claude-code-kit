import Link from "next/link";
import type { Product } from "@/server/catalog";
import { formatPercent } from "@/lib/pricing";
import { ResponsiveImage } from "../ResponsiveImage";
import { PhotoPlaceholder } from "../PhotoPlaceholder";
import { FavoriteButton } from "./FavoriteButton";
import { Price } from "./Price";

export function ProductCard({ product, sizes = "(min-width: 1180px) 22vw, (min-width: 760px) 30vw, 48vw" }: { product: Product; sizes?: string }) {
  const img = product.images[0];
  return (
    <article className="card">
      <div className="card-media ratio ratio-portrait">
        {img ? <ResponsiveImage media={img} sizes={sizes} /> : <PhotoPlaceholder title={product.name} compact />}
        <div className="card-badges">
          {product.promo ? <span className="badge badge-promo">−{formatPercent(product.promo.percent)}</span> : null}
          {product.isDemo ? <span className="badge badge-demo">Demo</span> : product.isNew && !product.promo ? <span className="badge badge-new">Novidade</span> : null}
        </div>
        <FavoriteButton slug={product.slug} name={product.name} />
      </div>
      <div>
        {product.category ? <p className="card-meta">{product.category.name}</p> : null}
        <h3 className="card-title">
          <Link href={`/pecas/${product.slug}`} className="card-link">
            {product.name}
          </Link>
        </h3>
      </div>
      <Price product={product} />
    </article>
  );
}
