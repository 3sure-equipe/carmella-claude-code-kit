import { describe, expect, it } from "vitest";
import { dateToStoreLocal, storeLocalToDate } from "./time";

describe("fuso America/Sao_Paulo", () => {
  it("converte horário de Brasília para UTC (UTC−3, sem horário de verão)", () => {
    expect(storeLocalToDate("2026-12-20T09:00")?.toISOString()).toBe("2026-12-20T12:00:00.000Z");
    expect(storeLocalToDate("2026-12-31T23:59")?.toISOString()).toBe("2027-01-01T02:59:00.000Z");
  });
  it("faz o caminho inverso para preencher o formulário", () => {
    expect(dateToStoreLocal("2026-12-20T12:00:00.000Z")).toBe("2026-12-20T09:00");
  });
  it("trata horário de verão histórico (2018, UTC−2)", () => {
    expect(storeLocalToDate("2018-12-20T09:00")?.toISOString()).toBe("2018-12-20T11:00:00.000Z");
  });
  it("rejeita datas inválidas", () => {
    expect(storeLocalToDate("2026-02-30T10:00")).toBeNull();
    expect(storeLocalToDate("ontem")).toBeNull();
    expect(storeLocalToDate("")).toBeNull();
  });
});
