import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PhotoPlaceholder } from "@/components/PhotoPlaceholder";
import { mediaSrc } from "@/components/ResponsiveImage";
import { FavoriteButton } from "@/components/site/FavoriteButton";
import { Gallery } from "@/components/site/Gallery";
import { Price } from "@/components/site/Price";
import { ProductCard } from "@/components/site/ProductCard";
import { ProductInquiry } from "@/components/site/ProductInquiry";
import { IconArrow } from "@/components/icons";
import { formatDay } from "@/lib/time";
import { siteUrl } from "@/lib/site-url";
import { getPublishedProductBySlug, listPublishedProducts, looksForProduct } from "@/server/catalog";
import { getSettings, pub } from "@/server/settings";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const p = (await getPublishedProductBySlug(slug));
  if (!p) return { title: "Peça não encontrada" };
  const img = p.images[0];
  return {
    title: p.name,
    description: (p.description || `${p.name} na Carmella Boutique, Cachoeira do Sul/RS.`).slice(0, 160),
    alternates: { canonical: `/pecas/${p.slug}` },
    openGraph: img ? { images: [{ url: mediaSrc(img, img.widths.find((w) => w >= 960) ?? img.widths.at(-1)!), alt: img.alt }] } : undefined,
    robots: p.isDemo ? { index: false } : undefined,
  };
}

export default async function ProductPage({ params }: { params: Params }) {
  const { slug } = await params;
  const p = (await getPublishedProductBySlug(slug));
  if (!p) notFound();
  const s = (await getSettings());
  const looks = (await looksForProduct(p.id));
  const related = p.category
    ? (await listPublishedProducts({ category: p.category.slug })).filter((x) => x.id !== p.id).slice(0, 4)
    : [];
  const url = `${siteUrl()}/pecas/${p.slug}`;

  return (
    <>
      <div className="wrap" style={{ paddingTop: "1.5rem" }}>
        <nav className="breadcrumbs" aria-label="Você está em">
          <ol>
            <li>
              <Link href="/pecas">Peças</Link>
            </li>
            {p.category ? (
              <li>
                <Link href={`/pecas?categoria=${p.category.slug}`}>{p.category.name}</Link>
              </li>
            ) : null}
            <li aria-current="page">{p.name}</li>
          </ol>
        </nav>
      </div>
      <div className="wrap pdp">
        {p.images.length ? (
          <Gallery images={p.images} name={p.name} />
        ) : (
          <div className="ratio ratio-portrait">
            <PhotoPlaceholder title={p.name} hint="Foto da peça a ser enviada pela loja." />
          </div>
        )}
        <div className="pdp-info">
          <div style={{ display: "grid", gap: ".75rem" }}>
            <div className="chips">
              {p.isNew ? <span className="badge badge-new">Novidade</span> : null}
              {p.isDemo ? <span className="badge badge-demo">Peça demonstrativa — não é estoque real</span> : null}
            </div>
            <h1>{p.name}</h1>
            <p className="note">Ref. {p.ref}</p>
          </div>
          <Price product={p} className="pdp-price" />
          {p.promo ? (
            <div className="promo-box">
              <strong>{p.promo.title}</strong>
              {p.promo.reasonLabel ? <span>{p.promo.reasonLabel}</span> : null}
              <span>Válido até {formatDay(p.promo.endsAt)}.</span>
              {p.promo.conditions ? <span>{p.promo.conditions}</span> : null}
            </div>
          ) : null}
          {p.description ? (
            <div className="prose">
              {p.description.split(/\n{2,}/).map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          ) : null}
          <ProductInquiry whatsapp={pub(s.whatsapp)} name={p.name} productRef={p.ref} url={url} colors={p.colors} sizes={p.sizes} />
          <FavoriteButton slug={p.slug} name={p.name} withLabel />
          <p className="note">Favoritos ficam salvos só neste aparelho e não reservam a peça.</p>
        </div>
      </div>

      {looks.length ? (
        <section className="section" style={{ paddingTop: 0 }} aria-labelledby="combina-title">
          <div className="wrap">
            <div className="section-head">
              <div>
                <p className="eyebrow">Monte seu look</p>
                <h2 id="combina-title">Combina com</h2>
              </div>
              <Link href={`/looks/${looks[0].slug}`} className="text-link">
                Montar o look “{looks[0].title}” <IconArrow width={16} />
              </Link>
            </div>
            <div className="product-grid cols-4">
              {looks[0].products
                .filter((x) => x.id !== p.id)
                .map((x) => (
                  <ProductCard key={x.id} product={x} />
                ))}
            </div>
          </div>
        </section>
      ) : null}

      {related.length ? (
        <section className="section" style={{ paddingTop: 0 }} aria-labelledby="rel-title">
          <div className="wrap">
            <div className="section-head">
              <h2 id="rel-title">Mais em {p.category?.name}</h2>
            </div>
            <div className="product-grid cols-4">
              {related.map((x) => (
                <ProductCard key={x.id} product={x} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
