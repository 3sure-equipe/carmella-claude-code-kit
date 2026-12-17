/** URL pública do site (sem barra final). Configure SITE_URL em produção. */
export function siteUrl(): string {
  return (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
}
