/**
 * DADOS DE DEMONSTRAÇÃO — somente para desenvolvimento/apresentação.
 * Cria peças, look e promoção marcados como demonstração, com imagens
 * abstratas (não são roupas e não representam estoque real).
 *
 *   npm run seed:demo            cria os itens
 *   npm run seed:demo -- --remove   apaga todos os itens de demonstração
 */
import sharp from "sharp";
import { closeDb, getDb, type Db } from "../src/server/db";
import { saveProduct, saveCategory, listCategories, saveLook } from "../src/server/catalog";
import { saveUpload } from "../src/server/media";
import { savePromotion } from "../src/server/promotions";
import { validatePromotion } from "../src/lib/promotion-input";
import { dateToStoreLocal } from "../src/lib/time";

async function remove(db: Db) {
  const looks = await db.run("DELETE FROM looks WHERE is_demo = 1");
  const promos = await db.run(
    "DELETE FROM promotions WHERE id IN (SELECT DISTINCT pi.promotion_id FROM promotion_items pi JOIN products p ON p.id = pi.product_id WHERE p.is_demo = 1)",
  );
  const prods = await db.run("DELETE FROM products WHERE is_demo = 1");
  console.log(`Removidos: ${prods} peças, ${looks} looks, ${promos} promoções de demonstração.`);
}

async function demoImage(label: string, bg: string, fg: string): Promise<number> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1500">
    <rect width="100%" height="100%" fill="${bg}"/>
    <circle cx="600" cy="640" r="330" fill="none" stroke="${fg}" stroke-opacity=".35" stroke-width="2"/>
    <text x="600" y="660" font-family="Georgia, serif" font-style="italic" font-size="78" fill="${fg}" text-anchor="middle">${label}</text>
    <text x="600" y="1360" font-family="Arial, sans-serif" font-size="34" letter-spacing="10" fill="${fg}" fill-opacity=".8" text-anchor="middle">DEMONSTRAÇÃO · NÃO É PEÇA REAL</text>
  </svg>`;
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  const file = new File([new Uint8Array(png)], "demo.png", { type: "image/png" });
  const m = await saveUpload(file, { alt: `Imagem de demonstração: ${label}`, source: "Gerada pelo script de demonstração", license: "Demonstração — substituir" });
  return m.id;
}

async function main() {
  const db = await getDb();
  if (process.argv.includes("--remove")) return remove(db);
  const ensureCat = async (name: string, sort: number) => {
    let c = (await listCategories()).find((x) => x.name === name);
    if (!c) {
      await saveCategory(null, name, sort);
      c = (await listCategories()).find((x) => x.name === name)!;
    }
    return c.id;
  };
  const vestidos = await ensureCat("Vestidos", 1);
  const conjuntos = await ensureCat("Conjuntos", 2);
  const alfaiataria = await ensureCat("Alfaiataria", 3);
  const blusas = await ensureCat("Blusas", 4);

  const palette = [
    ["#5a4034", "#f8f3eb"],
    ["#2f6b3c", "#f8f3eb"],
    ["#e2d4bf", "#3d2b22"],
    ["#9a2e24", "#f8f3eb"],
    ["#b2643d", "#f8f3eb"],
    ["#efe6d8", "#5a4034"],
  ];
  const items = [
    { name: "Vestido Midi Exemplo", cat: vestidos, price: 39990, sizes: ["P", "M", "G"], colors: ["Verde-oliva"], occ: ["festa", "casamento"], st: ["classico"] },
    { name: "Vestido Longo Exemplo", cat: vestidos, price: 54990, sizes: ["36", "38", "40"], colors: ["Terracota"], occ: ["casamento", "festa"], st: ["colorido"] },
    { name: "Conjunto Linho Exemplo", cat: conjuntos, price: 45990, sizes: ["P", "M"], colors: ["Areia"], occ: ["viagem", "dia-a-dia"], st: ["boho", "minimal"] },
    { name: "Blazer Alfaiataria Exemplo", cat: alfaiataria, price: 62990, sizes: ["38", "40", "42"], colors: ["Cacau"], occ: ["trabalho"], st: ["classico", "minimal"] },
    { name: "Calça Pantalona Exemplo", cat: alfaiataria, price: 32990, sizes: ["38", "40", "42", "44"], colors: ["Off-white"], occ: ["trabalho", "dia-a-dia"], st: ["minimal"] },
    { name: "Blusa Seda Exemplo", cat: blusas, price: 27990, sizes: ["P", "M", "G"], colors: ["Off-white", "Vermelho"], occ: ["trabalho", "festa"], st: ["classico"] },
  ];
  const ids: number[] = [];
  for (const [i, it] of items.entries()) {
    const [bg, fg] = palette[i % palette.length];
    const img = await demoImage(it.name.replace(" Exemplo", ""), bg, fg);
    const id = await saveProduct(null, {
      name: it.name,
      description: "Peça de DEMONSTRAÇÃO para testar o site. Substitua por peças reais no painel.",
      categoryId: it.cat,
      priceCents: it.price,
      showPrice: true,
      colors: it.colors,
      sizes: it.sizes,
      occasions: it.occ,
      styles: it.st,
      isNew: i < 4,
      isFeatured: i < 2,
      status: "published",
      sort: i,
      imageIds: [img],
    });
    await db.run("UPDATE products SET is_demo = 1 WHERE id = ?", id);
    ids.push(id);
  }
  const lookImg = await demoImage("Look de trabalho", "#3d2b22", "#f8f3eb");
  const lid = await saveLook(null, {
    title: "Look de trabalho (exemplo)",
    description: "Combinação de demonstração para testar “Monte seu look”.",
    mediaId: lookImg,
    status: "published",
    sort: 0,
    productIds: [ids[3], ids[4], ids[5]],
  });
  await db.run("UPDATE looks SET is_demo = 1 WHERE id = ?", lid);

  const owner = await db.get<{ id: number }>("SELECT id FROM users ORDER BY id LIMIT 1");
  const now = new Date();
  const v = validatePromotion({
    title: "Troca de coleção (exemplo)",
    reason: "troca_colecao",
    reasonOther: "",
    showReason: true,
    discountType: "percent",
    percent: 20,
    conditions: "Demonstração: condições de exemplo.",
    startsLocal: dateToStoreLocal(new Date(now.getTime() - 3600_000)),
    endsLocal: dateToStoreLocal(new Date(now.getTime() + 10 * 86400_000)),
    items: [
      { productId: ids[0], originalCents: 39990, promoCents: null },
      { productId: ids[2], originalCents: 45990, promoCents: null },
    ],
  });
  if (v.ok) await savePromotion(null, v.value, true, owner?.id ?? null);
  console.log(`Demonstração criada: ${ids.length} peças, 1 look e 1 promoção (todos marcados como demonstração).`);
}

main().finally(closeDb);
