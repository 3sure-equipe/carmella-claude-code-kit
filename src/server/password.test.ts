import { describe, expect, it } from "vitest";
import { hashPassword, passwordProblems, verifyPassword } from "./password";

describe("senhas", () => {
  it("gera hash scrypt e valida somente a senha correta", async () => {
    const h = await hashPassword("jabuticaba2026");
    expect(h.startsWith("scrypt$")).toBe(true);
    expect(h).not.toContain("jabuticaba2026");
    expect(await verifyPassword("jabuticaba2026", h)).toBe(true);
    expect(await verifyPassword("jabuticaba2027", h)).toBe(false);
  });
  it("exige senha minimamente forte", () => {
    expect(passwordProblems("curta1")).not.toBeNull();
    expect(passwordProblems("somenteletras")).not.toBeNull();
    expect(passwordProblems("vitrine-carmella-01")).toBeNull();
  });
});
