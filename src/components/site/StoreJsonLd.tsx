import type { SiteSettings } from "@/lib/site-types";
import { siteUrl } from "@/lib/site-url";
import { pub } from "@/server/settings";

/** Dados estruturados apenas com informações confirmadas no painel. */
export function StoreJsonLd({ s }: { s: SiteSettings }) {
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "ClothingStore",
    name: s.storeName,
    url: siteUrl(),
    areaServed: "Cachoeira do Sul, RS",
  };
  const insta = pub(s.instagram);
  if (insta) data.sameAs = [insta];
  const phone = pub(s.phone);
  if (phone) data.telephone = phone;
  const address = pub(s.address);
  if (address) {
    data.address = {
      "@type": "PostalAddress",
      streetAddress: address.split("\n")[0],
      addressLocality: "Cachoeira do Sul",
      addressRegion: "RS",
      addressCountry: "BR",
    };
  }
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
