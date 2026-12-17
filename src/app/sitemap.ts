import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";
import { listPublishedLooks, listPublishedProducts } from "@/server/catalog";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const pages = ["", "/pecas", "/promocoes", "/looks", "/curadoria", "/a-carmella", "/visite", "/privacidade"].map((p) => ({
    url: `${base}${p}`,
    changeFrequency: "weekly" as const,
  }));
  const products = (await listPublishedProducts())
    .filter((p) => !p.isDemo)
    .map((p) => ({ url: `${base}/pecas/${p.slug}`, lastModified: p.updatedAt }));
  const looks = (await listPublishedLooks())
    .filter((l) => !l.isDemo)
    .map((l) => ({ url: `${base}/looks/${l.slug}` }));
  return [...pages, ...products, ...looks];
}
