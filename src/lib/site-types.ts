/** Um dado comercial com marcação de verificação pelas proprietárias. */
export type VerifiedField = { value: string; verified: boolean; source: string };

export type SiteSettings = {
  storeName: string;
  tagline: string;
  whatsapp: VerifiedField; // somente dígitos, com DDI: 555137231307
  phone: VerifiedField; // exibição
  email: VerifiedField;
  address: VerifiedField;
  hours: VerifiedField; // uma linha por período
  instagram: VerifiedField; // URL
  shipping: VerifiedField; // frase sobre envios
  heroTitle: string;
  heroSubtitle: string;
  heroMediaId: number | null;
  logoMediaId: number | null;
  aboutTitle: string;
  aboutBody: string; // parágrafos separados por linha em branco
  aboutApproved: boolean;
  aboutMediaIds: number[];
  storeMediaIds: number[]; // fotos do espaço (Visite a loja)
};

export const OCCASIONS = [
  { value: "dia-a-dia", label: "Dia a dia" },
  { value: "trabalho", label: "Trabalho" },
  { value: "festa", label: "Festas e eventos" },
  { value: "casamento", label: "Casamentos e formaturas" },
  { value: "viagem", label: "Viagem e fim de semana" },
] as const;

export const STYLES = [
  { value: "classico", label: "Clássico e atemporal" },
  { value: "minimal", label: "Minimalista — menos é mais" },
  { value: "colorido", label: "Cor e estampa" },
  { value: "boho", label: "Leve e natural" },
] as const;

export function labelOf(list: readonly { value: string; label: string }[], v: string) {
  return list.find((x) => x.value === v)?.label ?? v;
}
