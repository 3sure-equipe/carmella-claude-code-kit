import { computePrice, type DiscountType } from "./pricing";
import { REASONS, type ReasonValue } from "./promotion-rules";
import { storeLocalToDate } from "./time";

/**
 * Validação compartilhada (cliente para mensagens imediatas, servidor como autoridade).
 * O cálculo de preço é sempre o de `pricing.ts`.
 */
export type PromotionDraft = {
  title: string;
  reason: string;
  reasonOther: string;
  showReason: boolean;
  discountType: DiscountType;
  percent: number | null;
  conditions: string;
  startsLocal: string; // datetime-local em horário de Brasília
  endsLocal: string;
  items: { productId: number; originalCents: number | null; promoCents: number | null }[];
};

export type ValidPromotion = {
  title: string;
  reason: ReasonValue;
  reasonOther: string;
  showReason: boolean;
  discountType: DiscountType;
  percent: number | null;
  conditions: string;
  startsAt: string;
  endsAt: string;
  items: { productId: number; originalCents: number; promoCents: number; percent: number }[];
};

export type ValidationResult =
  | { ok: true; value: ValidPromotion }
  | { ok: false; errors: Record<string, string>; itemErrors: Record<number, string> };

export function validatePromotion(d: PromotionDraft): ValidationResult {
  const errors: Record<string, string> = {};
  const itemErrors: Record<number, string> = {};
  const title = d.title.trim();
  if (!title) errors.title = "Dê um nome à promoção (ex.: “Últimas peças do verão”).";
  else if (title.length > 90) errors.title = "Use no máximo 90 caracteres.";
  if (!REASONS.some((r) => r.value === d.reason)) errors.reason = "Escolha o motivo da promoção.";
  if (d.reason === "outro" && !d.reasonOther.trim()) errors.reasonOther = "Descreva o motivo.";
  if (d.conditions.length > 400) errors.conditions = "Use no máximo 400 caracteres nas condições.";
  if (d.discountType !== "percent" && d.discountType !== "fixed") errors.discountType = "Escolha o tipo de desconto.";

  const start = storeLocalToDate(d.startsLocal);
  const end = storeLocalToDate(d.endsLocal);
  if (!start) errors.startsLocal = "Informe a data e hora de início.";
  if (!end) errors.endsLocal = "Informe a data e hora de término.";
  if (start && end && end.getTime() <= start.getTime()) errors.endsLocal = "O término precisa ser depois do início.";

  if (d.discountType === "percent") {
    if (d.percent == null) errors.percent = "Informe o percentual de desconto.";
    else if (!(d.percent > 0 && d.percent <= 100)) errors.percent = "O percentual deve ser maior que 0 e no máximo 100%.";
  }

  const seen = new Set<number>();
  const items: ValidPromotion["items"] = [];
  if (!d.items.length) errors.items = "Selecione pelo menos uma peça.";
  for (const it of d.items) {
    if (seen.has(it.productId)) continue;
    seen.add(it.productId);
    const r = computePrice({
      originalCents: it.originalCents ?? NaN,
      type: d.discountType,
      percent: d.percent,
      promoCents: it.promoCents,
    });
    if (!r.ok) {
      if (!(d.discountType === "percent" && errors.percent)) itemErrors[it.productId] = r.error;
      continue;
    }
    items.push({ productId: it.productId, originalCents: r.originalCents, promoCents: r.promoCents, percent: r.percent });
  }
  if (Object.keys(itemErrors).length && !errors.items) errors.items = "Revise os preços das peças marcadas.";

  if (Object.keys(errors).length || Object.keys(itemErrors).length) return { ok: false, errors, itemErrors };
  return {
    ok: true,
    value: {
      title,
      reason: d.reason as ReasonValue,
      reasonOther: d.reason === "outro" ? d.reasonOther.trim() : "",
      showReason: d.showReason,
      discountType: d.discountType,
      percent: d.discountType === "percent" ? d.percent : null,
      conditions: d.conditions.trim(),
      startsAt: start!.toISOString(),
      endsAt: end!.toISOString(),
      items,
    },
  };
}
