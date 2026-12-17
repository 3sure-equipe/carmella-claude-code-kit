import { describe, expect, it } from "vitest";
import { computePrice, formatBRL, parseMoneyToCents, parsePercent, percentFromPromo, promoFromPercent } from "./pricing";

describe("cálculo de preço promocional", () => {
  it("percentual → preço promocional arredondado ao centavo", () => {
    expect(promoFromPercent(29990, 20)).toBe(23992);
    expect(promoFromPercent(10000, 33.33)).toBe(6667);
    const r = computePrice({ originalCents: 29990, type: "percent", percent: 20 });
    expect(r).toEqual({ ok: true, originalCents: 29990, promoCents: 23992, percent: 20 });
  });

  it("preço fixo → percentual equivalente com 2 casas", () => {
    expect(percentFromPromo(30000, 19990)).toBe(33.37);
    const r = computePrice({ originalCents: 30000, type: "fixed", promoCents: 19990 });
    expect(r).toEqual({ ok: true, originalCents: 30000, promoCents: 19990, percent: 33.37 });
  });

  it("rejeita preço original zero ou negativo", () => {
    expect(computePrice({ originalCents: 0, type: "percent", percent: 10 }).ok).toBe(false);
    expect(computePrice({ originalCents: -100, type: "fixed", promoCents: 50 }).ok).toBe(false);
  });

  it("percentual precisa estar em (0, 100]", () => {
    expect(computePrice({ originalCents: 10000, type: "percent", percent: 0 }).ok).toBe(false);
    expect(computePrice({ originalCents: 10000, type: "percent", percent: 101 }).ok).toBe(false);
    expect(computePrice({ originalCents: 10000, type: "percent", percent: -5 }).ok).toBe(false);
  });

  it("100% zeraria o preço: bloqueado porque o preço promocional deve ser > 0", () => {
    const r = computePrice({ originalCents: 10000, type: "percent", percent: 100 });
    expect(r.ok).toBe(false);
  });

  it("desconto insignificante que não muda o preço é rejeitado", () => {
    expect(computePrice({ originalCents: 1, type: "percent", percent: 1 }).ok).toBe(false);
  });

  it("preço fixo deve ser > 0 e < original", () => {
    expect(computePrice({ originalCents: 10000, type: "fixed", promoCents: 0 }).ok).toBe(false);
    expect(computePrice({ originalCents: 10000, type: "fixed", promoCents: 10000 }).ok).toBe(false);
    expect(computePrice({ originalCents: 10000, type: "fixed", promoCents: 12000 }).ok).toBe(false);
    expect(computePrice({ originalCents: 10000, type: "fixed", promoCents: 9999 }).ok).toBe(true);
  });
});

describe("conversões", () => {
  it("interpreta valores digitados em reais", () => {
    expect(parseMoneyToCents("299,90")).toBe(29990);
    expect(parseMoneyToCents("1.299,90")).toBe(129990);
    expect(parseMoneyToCents("R$ 59")).toBe(5900);
    expect(parseMoneyToCents("59.9")).toBe(5990);
    expect(parseMoneyToCents("abc")).toBeNull();
    expect(parseMoneyToCents("")).toBeNull();
  });
  it("interpreta percentuais", () => {
    expect(parsePercent("15,5")).toBe(15.5);
    expect(parsePercent("20%")).toBe(20);
    expect(parsePercent("x")).toBeNull();
  });
  it("formata em reais", () => {
    expect(formatBRL(29990).replace(/\s/g, " ")).toBe("R$ 299,90");
  });
});
