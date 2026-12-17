import { getDb } from "./db";
import type { SiteSettings } from "@/lib/site-types";

/**
 * Valores iniciais vindos da pesquisa (dezembro/2026). Campos com verified=false
 * NÃO aparecem no site público até que as proprietárias confirmem no painel.
 */
export const DEFAULT_SETTINGS: SiteSettings = {
  storeName: "Carmella Boutique",
  tagline: "Vestindo as mulheres mais elegantes",
  whatsapp: {
    value: "555137231307",
    verified: true,
    source: "Link wa.me e telefone publicados na bio do Instagram oficial (@carmellastaevie_oficial). Confirmar se é o WhatsApp de atendimento.",
  },
  phone: {
    value: "(51) 3723-1307",
    verified: false,
    source: "Bio do Instagram oficial. O Perfil da Empresa no Google mostra outro número: (51) 99335-8766. Confirmar.",
  },
  email: { value: "", verified: false, source: "Diretório público cita um e-mail não confirmado. Preencher com o e-mail oficial." },
  address: {
    value: "Av. Presidente Vargas, 1555 — Sala 104, Centro\nCachoeira do Sul/RS — CEP 96506-001",
    verified: false,
    source: "Perfil da Empresa no Google e diretório público (um cita 'Sala', outro 'Loja' 104). Confirmar.",
  },
  hours: {
    value: "Segunda a sexta: 9h às 12h e 13h30 às 18h30\nSábado: 9h às 12h30",
    verified: false,
    source: "Perfil da Empresa no Google (que também lista domingo aberto — provável erro). Confirmar.",
  },
  instagram: { value: "https://www.instagram.com/carmellastaevie_oficial/", verified: true, source: "Link fornecido pelo cliente." },
  shipping: { value: "Enviamos para todo o Brasil.", verified: false, source: "Bio do Instagram oficial. Confirmar condições antes de divulgar no site." },
  heroTitle: "Menos é mais. E cada detalhe importa.",
  heroSubtitle: "Moda feminina com curadoria pessoal, no coração de Cachoeira do Sul.",
  heroMediaId: null,
  logoMediaId: null,
  aboutTitle: "Uma loja com alma de casa",
  aboutBody: [
    "RASCUNHO — APROVAR COM A CARMELLA ANTES DE PUBLICAR.",
    "À frente da Carmella está Carmen Staevie, nome conhecido da moda em Cachoeira do Sul. Em 2016, a Revista Linda já registrava mais de três décadas de dedicação dela ao ramo — e um olhar que se resume em poucas palavras: menos é mais.",
    "Essa curadoria aparece em cada arara: peças escolhidas uma a uma, pensadas para combinar entre si e acompanhar a cliente do dia a dia às ocasiões especiais.",
    "A loja foi pensada como extensão desse olhar: madeira, texturas naturais, cor na medida certa e atendimento de quem conhece cada cliente pelo nome.",
  ].join("\n\n"),
  aboutApproved: false,
  aboutMediaIds: [],
  storeMediaIds: [],
};

export function getSettings(): SiteSettings {
  const row = getDb().prepare("SELECT value FROM settings WHERE key = 'site'").get() as { value: string } | undefined;
  if (!row) return DEFAULT_SETTINGS;
  try {
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(row.value) as Partial<SiteSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(s: SiteSettings): void {
  getDb()
    .prepare(
      `INSERT INTO settings (key, value, updated_at) VALUES ('site', ?, strftime('%Y-%m-%dT%H:%M:%fZ','now'))
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    )
    .run(JSON.stringify(s));
}

/** Valor público de um campo: só se verificado. */
export function pub(f: { value: string; verified: boolean }): string | null {
  return f.verified && f.value.trim() ? f.value.trim() : null;
}
