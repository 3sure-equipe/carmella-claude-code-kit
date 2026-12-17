import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PhotoPlaceholder } from "@/components/PhotoPlaceholder";
import { ResponsiveImage } from "@/components/ResponsiveImage";
import { LookBuilder } from "@/components/site/LookBuilder";
import { formatBRL } from "@/lib/pricing";
import { siteUrl } from "@/lib/site-url";
import { getPublishedLookBySlug, type Product } from "@/server/catalog";
import { getSettings, pub } from "@/server/settings";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const look = (await getPublishedLookBySlug((await params).slug));
  if (!look) return { title: "Look não encontrado" };
  return { title: look.title, description: look.description || `Look ${look.title} — Carmella Boutique.`, alternates: { canonical: `/looks/${look.slug}` } };
}

function priceLabel(p: Product) {
  if (p.promo) return `${formatBRL(p.promo.promoCents)} (promoção)`;
  if (p.priceCents != null && p.showPrice) return formatBRL(p.priceCents);
  return "Preço sob consulta";
}

export default async function LookPage({ params }: { params: Params }) {
  const look = (await getPublishedLookBySlug((await params).slug));
  if (!look) notFound();
  const s = (await getSettings());
  return (
    <div className="wrap pdp">
      <div className="ratio ratio-tall">
        {look.media ? <ResponsiveImage media={look.media} sizes="(min-width: 960px) 55vw, 100vw" priority /> : <PhotoPlaceholder title={look.title} hint="Foto do look completo" />}
      </div>
      <div className="pdp-info">
        <nav className="breadcrumbs" aria-label="Você está em">
          <ol>
            <li>
              <Link href="/looks">Looks</Link>
            </li>
            <li aria-current="page">{look.title}</li>
          </ol>
        </nav>
        <p className="eyebrow">Monte seu look</p>
        <h1>{look.title}</h1>
        {look.isDemo ? <span className="badge badge-demo" style={{ justifySelf: "start" }}>Look demonstrativo</span> : null}
        {look.description ? <p className="lede">{look.description}</p> : null}
        <LookBuilder
          title={look.title}
          whatsapp={pub(s.whatsapp)}
          url={`${siteUrl()}/looks/${look.slug}`}
          items={look.products.map((p) => ({
            id: p.id,
            slug: p.slug,
            name: p.name,
            ref: p.ref,
            sizes: p.sizes,
            priceLabel: priceLabel(p),
            thumb: p.images[0] ? <ResponsiveImage media={p.images[0]} sizes="84px" alt="" /> : <PhotoPlaceholder title={p.name} compact />,
          }))}
        />
      </div>
    </div>
  );
}
