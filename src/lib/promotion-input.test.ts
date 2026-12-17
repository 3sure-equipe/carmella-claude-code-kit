import { describe, expect, it } from "vitest";
import { validatePromotion, type PromotionDraft } from "./promotion-input";

const base: PromotionDraft = {
  title: "Últimas peças",
  reason: "ultimas_pecas",
  reasonOther: "",
  showReason: true,
  discountType: "percent",
  percent: 30,
  conditions: "",
  startsLocal: "2026-12-20T09:00",
  endsLocal: "2026-12-31T18:30",
  items: [
    { productId: 1, originalCents: 29990, promoCents: null },
    { productId: 2, originalCents: 45000, promoCents: null },
  ],
};

describe("validação de promoção", () => {
  it("percentual: calcula o preço de cada peça e converte datas para UTC", () => {
    const r = validatePromotion(base);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.items).toEqual([
      { productId: 1, originalCents: 29990, promoCents: 20993, percent: 30 },
      { productId: 2, originalCents: 45000, promoCents: 31500, percent: 30 },
    ]);
    expect(r.value.startsAt).toBe("2026-12-20T12:00:00.000Z");
  });

  it("preço fixo: calcula o percentual equivalente por peça", () => {
    const r = validatePromotion({
      ...base,
      discountType: "fixed",
      percent: null,
      items: [{ productId: 1, originalCents: 30000, promoCents: 19990 }],
    });
    expect(r.ok && r.value.items[0].percent).toBe(33.37);
  });

  it("bloqueia término antes do início", () => {
    const r = validatePromotion({ ...base, endsLocal: "2026-12-19T09:00" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.endsLocal).toBeTruthy();
  });

  it("bloqueia preço fixo maior ou igual ao original e aponta a peça", () => {
    const r = validatePromotion({
      ...base,
      discountType: "fixed",
      items: [{ productId: 7, originalCents: 10000, promoCents: 10000 }],
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.itemErrors[7]).toMatch(/menor que o preço original/);
  });

  it("exige motivo descrito quando 'outro' e ao menos uma peça", () => {
    const r = validatePromotion({ ...base, reason: "outro", items: [] });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors.reasonOther).toBeTruthy();
      expect(r.errors.items).toBeTruthy();
    }
  });

  it("percentual fora do intervalo é rejeitado", () => {
    expect(validatePromotion({ ...base, percent: 0 }).ok).toBe(false);
    expect(validatePromotion({ ...base, percent: 120 }).ok).toBe(false);
  });
});
