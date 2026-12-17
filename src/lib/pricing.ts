/**
 * Regras de preço das promoções — fonte única usada pelo painel (prévia)
 * e pelo servidor (validação/gravação). Valores monetários em centavos.
 */

export type DiscountType = "percent" | "fixed";

export type PriceResult =
  | { ok: true; originalCents: number; promoCents: number; percent: number }
  | { ok: false; error: string };

/** Arredonda para 2 casas decimais (meio para cima). */
export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/** preço_promocional = original × (1 − percentual/100), arredondado ao centavo. */
export function promoFromPercent(originalCents: number, percent: number): number {
  return Math.round(originalCents * (1 - percent / 100));
}

/** Percentual equivalente a partir do preço promocional fixo, 2 casas. */
export function percentFromPromo(originalCents: number, promoCents: number): number {
  return round2((1 - promoCents / originalCents) * 100);
}

export function computePrice(input: {
  originalCents: number;
  type: DiscountType;
  percent?: number | null;
  promoCents?: number | null;
}): PriceResult {
  const { originalCents, type } = input;
  if (!Number.isFinite(originalCents) || !Number.isInteger(originalCents) || originalCents <= 0) {
    return { ok: false, error: "Informe um preço original maior que zero." };
  }
  if (type === "percent") {
    const p = input.percent;
    if (p == null || !Number.isFinite(p)) return { ok: false, error: "Informe o percentual de desconto." };
    if (p <= 0 || p > 100) return { ok: false, error: "O percentual deve ser maior que 0 e no máximo 100%." };
    const promoCents = promoFromPercent(originalCents, p);
    if (promoCents <= 0) {
      return { ok: false, error: "Com esse percentual o preço final fica zerado. O preço promocional precisa ser maior que zero." };
    }
    if (promoCents >= originalCents) {
      return { ok: false, error: "O desconto é pequeno demais para alterar o preço. Aumente o percentual." };
    }
    return { ok: true, originalCents, promoCents, percent: round2(p) };
  }
  const promo = input.promoCents;
  if (promo == null || !Number.isFinite(promo) || !Number.isInteger(promo)) {
    return { ok: false, error: "Informe o preço promocional." };
  }
  if (promo <= 0) return { ok: false, error: "O preço promocional deve ser maior que zero." };
  if (promo >= originalCents) return { ok: false, error: "O preço promocional deve ser menor que o preço original." };
  return { ok: true, originalCents, promoCents: promo, percent: percentFromPromo(originalCents, promo) };
}

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function formatBRL(cents: number): string {
  return brl.format(cents / 100);
}

export function formatPercent(p: number): string {
  const v = round2(p);
  return `${v.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`;
}

/** Converte "1.234,56", "1234.56", "R$ 99,90" em centavos. Retorna null se inválido. */
export function parseMoneyToCents(raw: string | null | undefined): number | null {
  if (raw == null) return null;
  let s = String(raw).replace(/[R$\s]/g, "").trim();
  if (!s) return null;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  return Math.round(Number(s) * 100);
}

/** Converte "15", "15,5", "15.5" em número. */
export function parsePercent(raw: string | null | undefined): number | null {
  if (raw == null) return null;
  const s = String(raw).replace("%", "").replace(",", ".").trim();
  if (!s || !/^\d+(\.\d+)?$/.test(s)) return null;
  return Number(s);
}

export function centsToInput(cents: number | null | undefined): string {
  if (cents == null) return "";
  return (cents / 100).toFixed(2).replace(".", ",");
}
