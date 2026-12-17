import { describe, expect, it } from "vitest";
import { effectiveStatus, findConflicts, isPubliclyVisible } from "./promotion-rules";

const base = { startsAt: "2026-12-01T03:00:00.000Z", endsAt: "2026-12-31T03:00:00.000Z" };

describe("status efetivo", () => {
  it("publicada antes do início fica agendada", () => {
    expect(effectiveStatus({ ...base, status: "published" }, new Date("2026-11-30T12:00:00Z"))).toBe("scheduled");
  });
  it("publicada dentro do período está no ar", () => {
    expect(effectiveStatus({ ...base, status: "published" }, new Date("2026-12-15T12:00:00Z"))).toBe("active");
  });
  it("publicada após o fim é expirada e não aparece no site", () => {
    const now = new Date("2026-12-31T03:00:00Z");
    expect(effectiveStatus({ ...base, status: "published" }, now)).toBe("expired");
    expect(isPubliclyVisible({ ...base, status: "published" }, now)).toBe(false);
  });
  it("pausada, rascunho e encerrada nunca aparecem", () => {
    const now = new Date("2026-12-15T12:00:00Z");
    for (const status of ["paused", "draft", "ended"] as const) {
      expect(isPubliclyVisible({ ...base, status }, now)).toBe(false);
    }
  });
});

describe("conflitos", () => {
  const now = new Date("2026-12-10T12:00:00Z");
  const others = [
    { id: 1, title: "Natal", status: "published" as const, ...base, productIds: [10, 11] },
    { id: 2, title: "Rascunho", status: "draft" as const, ...base, productIds: [10] },
    { id: 3, title: "Janeiro", status: "published" as const, startsAt: "2027-01-05T03:00:00.000Z", endsAt: "2027-01-20T03:00:00.000Z", productIds: [10] },
  ];
  it("detecta peça em outra promoção publicada com período sobreposto", () => {
    const c = findConflicts({ startsAt: "2026-12-20T03:00:00.000Z", endsAt: "2027-01-10T03:00:00.000Z", productIds: [10, 12] }, others, now);
    expect(c.map((x) => x.promotionId).sort()).toEqual([1, 3]);
    expect(c.find((x) => x.promotionId === 1)?.productIds).toEqual([10]);
  });
  it("ignora rascunhos, a própria promoção e períodos que só se encostam", () => {
    expect(findConflicts({ id: 1, ...base, productIds: [10] }, others, now)).toEqual([]);
    expect(findConflicts({ startsAt: base.endsAt, endsAt: "2027-01-02T03:00:00.000Z", productIds: [10] }, others, now)).toEqual([]);
  });
});
