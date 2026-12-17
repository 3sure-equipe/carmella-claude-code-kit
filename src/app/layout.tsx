import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Dancing_Script, Manrope } from "next/font/google";
import { siteUrl } from "@/lib/site-url";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});
const manrope = Manrope({ subsets: ["latin", "latin-ext"], variable: "--font-manrope", display: "swap" });
// Wordmark provisório, próximo do lettering do logo oficial, até recebermos o arquivo vetorial.
const script = Dancing_Script({ subsets: ["latin"], weight: ["600"], variable: "--font-script-face", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "Carmella Boutique — Moda feminina em Cachoeira do Sul", template: "%s · Carmella Boutique" },
  description:
    "Carmella Boutique: moda feminina com curadoria pessoal em Cachoeira do Sul/RS. Conheça as peças, looks e promoções e fale com a loja pelo WhatsApp.",
  openGraph: { type: "website", locale: "pt_BR", siteName: "Carmella Boutique" },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = { themeColor: "#5a4034", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={`${cormorant.variable} ${manrope.variable} ${script.variable}`}>
      <body>{children}</body>
    </html>
  );
}
