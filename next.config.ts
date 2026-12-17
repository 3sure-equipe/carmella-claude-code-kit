import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  // Modelo de cache clássico: páginas públicas são renderizadas por requisição
  // para que promoções agendadas/expiradas reflitam o horário atual.
  cacheComponents: false,
  poweredByHeader: false,
  serverExternalPackages: ["sharp"],
  // Retrato do banco e das fotos para hospedagens sem disco (ver scripts/snapshot.ts)
  outputFileTracingIncludes: { "/**": ["./deploy-data/**/*"] },
  experimental: {
    serverActions: { bodySizeLimit: "15mb" },
  },
  async headers() {
    // NOINDEX=1: versão de apresentação, fora dos buscadores
    const extra = process.env.NOINDEX === "1" ? [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] : [];
    return [{ source: "/:path*", headers: [...securityHeaders, ...extra] }];
  },
};

export default nextConfig;
