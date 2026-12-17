import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

// Banco Postgres embutido (PGlite) em memória, isolado por execução
delete process.env.DATABASE_URL;
process.env.PGLITE_DIR = "memory://";

type Catalog = typeof import("./catalog");
type Promos = typeof import("./promotions");
type MediaMod = typeof import("./media");
let catalog: Catalog;
let promos: Promos;
let media: MediaMod;
let a: number;
let b: number;

const iso = (s: string) => new Date(s).toISOString();
// Só o relógio (Date) é simulado; os timers reais continuam para o banco funcionar.
const fakeNow = (s: string) => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(s));
};

beforeAll(async () => {
  catalog = await import("./catalog");
  promos = await import("./promotions");
  media = await import("./media");
  const base = { description: "", categoryId: null, showPrice: true, colors: [], sizes: ["P"], occasions: [], styles: [], isNew: false, isFeatured: false, status: "published" as const, sort: 0, imageIds: [] };
  a = await catalog.saveProduct(null, { ...base, name: "Vestido A", priceCents: 30000 });
  b = await catalog.saveProduct(null, { ...base, name: "Blusa B", priceCents: 10000 });
}, 60_000);

afterAll(async () => {
  vi.useRealTimers();
  await (await import("./db")).closeDb();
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
  it("agendada não aparece antes do início; aparece durante; some ao expirar", async () => {
    fakeNow("2026-12-05T12:00:00Z");
    const id = await promos.savePromotion(null, promo(), true, null);
    expect((await promos.getPromotion(id))?.effective).toBe("scheduled");
    expect(await promos.listActivePromotionsPublic()).toHaveLength(0);
    expect((await catalog.getPublishedProductBySlug("vestido-a"))?.promo).toBeNull();

    fakeNow("2026-12-15T12:00:00Z");
    expect(await promos.listActivePromotionsPublic()).toHaveLength(1);
    expect((await catalog.getPublishedProductBySlug("vestido-a"))?.promo?.promoCents).toBe(27000);

    fakeNow("2026-12-20T12:00:00Z");
    expect((await promos.getPromotion(id))?.effective).toBe("expired");
    expect(await promos.listActivePromotionsPublic()).toHaveLength(0);
    expect((await catalog.getPublishedProductBySlug("vestido-a"))?.promo).toBeNull();
    await promos.changePromotionStatus(id, "end");
    vi.useRealTimers();
  });

  it("bloqueia publicar promoção conflitante na mesma peça e período", async () => {
    fakeNow("2026-12-01T12:00:00Z");
    const first = await promos.savePromotion(null, promo({ title: "Primeira" }), true, null);
    await expect(promos.savePromotion(null, promo({ title: "Segunda" }), true, null)).rejects.toThrow(promos.PromotionConflictError);
    // como rascunho pode; ao publicar, bloqueia
    const draft = await promos.savePromotion(null, promo({ title: "Rascunho" }), false, null);
    await expect(promos.changePromotionStatus(draft, "publish")).rejects.toThrow(/outra promoção/);
    // pausando a primeira, a segunda pode ser publicada; retomar a primeira passa a conflitar
    await promos.changePromotionStatus(first, "pause");
    await promos.changePromotionStatus(draft, "publish");
    await expect(promos.changePromotionStatus(first, "resume")).rejects.toThrow(promos.PromotionConflictError);
    await promos.changePromotionStatus(draft, "end");
    await promos.changePromotionStatus(first, "end");
    vi.useRealTimers();
  });

  it("encerrada não volta ao ar; duplicar cria rascunho com as mesmas peças", async () => {
    const id = await promos.savePromotion(null, promo({ title: "Natal", startsAt: iso("2030-12-01T03:00:00Z"), endsAt: iso("2030-12-26T03:00:00Z") }), false, null);
    await promos.changePromotionStatus(id, "end");
    await expect(promos.changePromotionStatus(id, "publish")).rejects.toThrow(/Duplicar/);
    const copy = await promos.duplicatePromotion(id, null);
    const p = (await promos.getPromotion(copy))!;
    expect(p.status).toBe("draft");
    expect(p.title).toBe("Natal (cópia)");
    expect(p.items.map((i) => i.productId)).toEqual([a]);
  });

  it("não publica promoção com período já encerrado e só apaga rascunhos", async () => {
    const old = promo({ startsAt: iso("2020-01-01T03:00:00Z"), endsAt: iso("2020-01-10T03:00:00Z"), items: [{ productId: b, originalCents: 10000, promoCents: 5000, percent: 50 }] });
    await expect(promos.savePromotion(null, old, true, null)).rejects.toThrow(/já passou/);
    const id = await promos.savePromotion(null, old, false, null);
    await promos.deletePromotionIfDraft(id);
    expect(await promos.getPromotion(id)).toBeNull();
  });

  it("o banco recusa preço promocional inválido mesmo se a validação for burlada", async () => {
    await expect(
      promos.savePromotion(null, promo({ items: [{ productId: b, originalCents: 10000, promoCents: 12000, percent: 1 }] }), false, null),
    ).rejects.toThrow();
    // a transação foi desfeita: nenhuma promoção "Teste" órfã ficou gravada sem itens
    expect((await promos.listPromotions()).filter((p) => p.title === "Teste" && !p.items.length)).toHaveLength(0);
  });
});

describe("catálogo e looks", () => {
  it("cria look com duas peças e encontra pela peça; slug único", async () => {
    const lid = await catalog.saveLook(null, { title: "Look teste", description: "", mediaId: null, status: "published", sort: 0, productIds: [a, b] });
    const look = await catalog.getPublishedLookBySlug("look-teste");
    expect(look?.id).toBe(lid);
    expect(look?.products.map((p) => p.id)).toEqual([a, b]);
    expect((await catalog.looksForProduct(a)).map((l) => l.id)).toContain(lid);
    const other = await catalog.saveProduct(null, { ...(await catalog.adminGetProduct(a))!, imageIds: [], categoryId: null });
    expect((await catalog.adminGetProduct(other))?.slug).toBe("vestido-a-2");
  });
});

describe("upload de imagens", () => {
  it("gera versões WebP responsivas no banco e rejeita formatos não aceitos", async () => {
    const png = await sharp({ create: { width: 1200, height: 1500, channels: 3, background: "#5a4034" } }).png().toBuffer();
    const m = await media.saveUpload(new File([new Uint8Array(png)], "foto.png", { type: "image/png" }), { alt: "Teste", source: "teste", license: "teste" });
    expect(m.width).toBe(1200);
    expect(m.widths).toEqual([480, 960, 1200]);
    for (const w of m.widths) {
      const data = await media.getMediaFile(m.key, w);
      expect(data && (await sharp(data).metadata()).width).toBe(w);
    }
    await expect(media.saveUpload(new File(["x"], "a.gif", { type: "image/gif" }), { alt: "" })).rejects.toThrow(/JPG/);
  });
});
