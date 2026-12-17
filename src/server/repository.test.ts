import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

// Banco e uploads isolados em pasta temporária
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "carmella-test-"));
process.env.DATA_DIR = dir;

type Catalog = typeof import("./catalog");
type Promos = typeof import("./promotions");
type MediaMod = typeof import("./media");
let catalog: Catalog;
let promos: Promos;
let media: MediaMod;
let a: number;
let b: number;

const iso = (s: string) => new Date(s).toISOString();

beforeAll(async () => {
  catalog = await import("./catalog");
  promos = await import("./promotions");
  media = await import("./media");
  const base = { description: "", categoryId: null, showPrice: true, colors: [], sizes: ["P"], occasions: [], styles: [], isNew: false, isFeatured: false, status: "published" as const, sort: 0, imageIds: [] };
  a = catalog.saveProduct(null, { ...base, name: "Vestido A", priceCents: 30000 });
  b = catalog.saveProduct(null, { ...base, name: "Blusa B", priceCents: 10000 });
});

afterAll(() => {
  vi.useRealTimers();
});

const promo = (over: Partial<import("@/lib/promotion-input").ValidPromotion> = {}) => ({
  title: "Teste",
  reason: "troca_colecao" as const,
  reasonOther: "",
  showReason: true,
  discountType: "percent" as const,
  percent: 10,
  conditions: "",
  startsAt: iso("2026-12-10T12:00:00Z"),
  endsAt: iso("2026-12-20T12:00:00Z"),
  items: [{ productId: a, originalCents: 30000, promoCents: 27000, percent: 10 }],
  ...over,
});

describe("repositório de promoções", () => {
  it("agendada não aparece antes do início; aparece durante; some ao expirar", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-05T12:00:00Z"));
    const id = promos.savePromotion(null, promo(), true, null);
    expect(promos.getPromotion(id)?.effective).toBe("scheduled");
    expect(promos.listActivePromotionsPublic()).toHaveLength(0);
    expect(catalog.getPublishedProductBySlug("vestido-a")?.promo).toBeNull();

    vi.setSystemTime(new Date("2026-12-15T12:00:00Z"));
    expect(promos.listActivePromotionsPublic()).toHaveLength(1);
    expect(catalog.getPublishedProductBySlug("vestido-a")?.promo?.promoCents).toBe(27000);

    vi.setSystemTime(new Date("2026-12-20T12:00:00Z"));
    expect(promos.getPromotion(id)?.effective).toBe("expired");
    expect(promos.listActivePromotionsPublic()).toHaveLength(0);
    expect(catalog.getPublishedProductBySlug("vestido-a")?.promo).toBeNull();
    promos.changePromotionStatus(id, "end");
    vi.useRealTimers();
  });

  it("bloqueia publicar promoção conflitante na mesma peça e período", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-01T12:00:00Z"));
    const first = promos.savePromotion(null, promo({ title: "Primeira" }), true, null);
    expect(() => promos.savePromotion(null, promo({ title: "Segunda" }), true, null)).toThrow(promos.PromotionConflictError);
    // como rascunho pode; ao publicar, bloqueia
    const draft = promos.savePromotion(null, promo({ title: "Rascunho" }), false, null);
    expect(() => promos.changePromotionStatus(draft, "publish")).toThrow(/outra promoção/);
    // pausando a primeira, a segunda pode ser publicada; retomar a primeira passa a conflitar
    promos.changePromotionStatus(first, "pause");
    promos.changePromotionStatus(draft, "publish");
    expect(() => promos.changePromotionStatus(first, "resume")).toThrow(promos.PromotionConflictError);
    promos.changePromotionStatus(draft, "end");
    promos.changePromotionStatus(first, "end");
    vi.useRealTimers();
  });

  it("encerrada não volta ao ar; duplicar cria rascunho com as mesmas peças", () => {
    const id = promos.savePromotion(null, promo({ title: "Natal", startsAt: iso("2030-12-01T03:00:00Z"), endsAt: iso("2030-12-26T03:00:00Z") }), false, null);
    promos.changePromotionStatus(id, "end");
    expect(() => promos.changePromotionStatus(id, "publish")).toThrow(/Duplicar/);
    const copy = promos.duplicatePromotion(id, null);
    const p = promos.getPromotion(copy)!;
    expect(p.status).toBe("draft");
    expect(p.title).toBe("Natal (cópia)");
    expect(p.items.map((i) => i.productId)).toEqual([a]);
  });

  it("não publica promoção com período já encerrado e só apaga rascunhos", () => {
    const old = promo({ startsAt: iso("2020-01-01T03:00:00Z"), endsAt: iso("2020-01-10T03:00:00Z"), items: [{ productId: b, originalCents: 10000, promoCents: 5000, percent: 50 }] });
    expect(() => promos.savePromotion(null, old, true, null)).toThrow(/já passou/);
    const id = promos.savePromotion(null, old, false, null);
    promos.deletePromotionIfDraft(id);
    expect(promos.getPromotion(id)).toBeNull();
  });

  it("o banco recusa preço promocional inválido mesmo se a validação for burlada", () => {
    expect(() =>
      promos.savePromotion(null, promo({ items: [{ productId: b, originalCents: 10000, promoCents: 12000, percent: 1 }] }), false, null),
    ).toThrow();
  });
});

describe("upload de imagens", () => {
  it("gera versões WebP responsivas e rejeita formatos não aceitos", async () => {
    const png = await sharp({ create: { width: 1200, height: 1500, channels: 3, background: "#5a4034" } }).png().toBuffer();
    const m = await media.saveUpload(new File([new Uint8Array(png)], "foto.png", { type: "image/png" }), { alt: "Teste", source: "teste", license: "teste" });
    expect(m.width).toBe(1200);
    expect(m.widths).toEqual([480, 960, 1200]);
    for (const w of m.widths) expect(fs.existsSync(path.join(dir, "uploads", `${m.key}-${w}.webp`))).toBe(true);
    await expect(media.saveUpload(new File(["x"], "a.gif", { type: "image/gif" }), { alt: "" })).rejects.toThrow(/JPG/);
  });
});
