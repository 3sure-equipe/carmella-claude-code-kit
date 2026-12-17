/**
 * APRESENTAÇÃO — monta o site com fotos reais do Instagram oficial da Carmella
 * (uso autorizado pela responsável pelo projeto, dez/2026, para apresentação).
 *
 * Remove os itens de demonstração, cadastra peças, looks, fotos da loja,
 * dados de contato e uma promoção de exemplo.
 *
 * ATENÇÃO: preços, tamanhos e a promoção são VALORES DE EXEMPLO para a
 * apresentação. Trocar no painel antes de publicar o site.
 *
 *   npm run seed:apresentacao                 (fotos em data/instagram)
 *   npm run seed:apresentacao -- --dir <pasta>
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { closeDb, getDb } from "../src/server/db";
import { listCategories, saveCategory, saveLook, saveProduct } from "../src/server/catalog";
import { saveUpload } from "../src/server/media";
import { savePromotion } from "../src/server/promotions";
import { getSettings, saveSettings } from "../src/server/settings";
import { validatePromotion } from "../src/lib/promotion-input";
import { dateToStoreLocal } from "../src/lib/time";

const dirArg = process.argv.indexOf("--dir");
const DIR = path.resolve(dirArg > -1 ? process.argv[dirArg + 1] : "data/instagram");
const LICENSE =
  "Instagram oficial da Carmella — uso autorizado para a apresentação (dez/2026). Confirmar autorização da modelo e do fotógrafo antes de publicar.";


const postUrl = (file: string) => `https://www.instagram.com/carmellastaevie_oficial/p/${file.replace(/-\d+\.jpg$/, "")}/`;

async function photo(file: string, alt: string, crop?: { left: number; top: number; width: number; height: number }) {
  const full = path.join(DIR, file);
  if (!fs.existsSync(full)) throw new Error(`Foto não encontrada: ${full}`);
  let buf: Buffer = fs.readFileSync(full);
  // Recorte do ambiente (não de roupa): clareia as sombras da foto em contraluz.
  if (crop) buf = await sharp(buf).extract(crop).linear(1.35, 18).modulate({ brightness: 1.25 }).jpeg({ quality: 92 }).toBuffer();
  const f = new File([new Uint8Array(buf)], file, { type: "image/jpeg" });
  const m = await saveUpload(f, { alt, source: `${postUrl(file)}${crop ? " (recorte)" : ""}`, license: LICENSE });
  return m.id;
}

async function ensureCat(name: string, sort: number) {
  let c = (await listCategories()).find((x) => x.name === name);
  if (!c) {
    await saveCategory(null, name, sort);
    c = (await listCategories()).find((x) => x.name === name)!;
  }
  return c.id;
}

async function main() {
  const db = await getDb();
  if (await db.get("SELECT 1 FROM products WHERE is_demo = 0 LIMIT 1")) {
    console.error("Já existem peças reais cadastradas. Script interrompido para não duplicar nada.");
    process.exitCode = 1;
    return;
  }

  // 1. Remove os itens de demonstração (e as promoções ligadas a eles).
  await db.run("DELETE FROM looks WHERE is_demo = 1");
  await db.run(
    "DELETE FROM promotions WHERE id IN (SELECT DISTINCT pi.promotion_id FROM promotion_items pi JOIN products p ON p.id = pi.product_id WHERE p.is_demo = 1)",
  );
  await db.run("DELETE FROM products WHERE is_demo = 1");

  const conjuntos = await ensureCat("Conjuntos", 1);
  const saias = await ensureCat("Saias", 2);
  const blusas = await ensureCat("Blusas", 3);
  for (const old of ["Vestidos", "Alfaiataria"]) {
    const c = (await listCategories()).find((x) => x.name === old);
    const used = c && (await db.get("SELECT 1 FROM products WHERE category_id = ? LIMIT 1", c.id));
    if (c && !used) await db.run("DELETE FROM categories WHERE id = ?", c.id);
  }

  const P = {
    linho1: await photo("DdSBgFYEZtj-1.jpg", "Conjunto Carmim em linho cru: jaqueta com zíper e capuz e calça ampla, na entrada da Carmella"),
    linho2: await photo("DdSBgFYEZtj-2.jpg", "Conjunto Carmim em linho cru, com bolsa vinho, em frente à vitrine da Carmella"),
    saia1: await photo("DdjvhPjkaZb-1.jpg", "Saia midi de couro caramelo com fenda e blusa de seda off-white frente única"),
    saia2: await photo("DdjvhPjkaZb-2.jpg", "Blusa de seda off-white de gola alta frente única com saia de couro caramelo"),
    saia3: await photo("DdjvhPjkaZb-3.jpg", "Detalhe da blusa de seda frente única e da saia de couro, sentada em poltrona de couro"),
    couro1: await photo("DdEuiJNERA1-1.jpg", "Conjunto em couro caramelo Carol Rossato: colete com faixa na cintura e calça reta"),
    couro2: await photo("DdEuiJNERA1-2.jpg", "Detalhe da gola e da faixa do colete de couro caramelo"),
    couro3: await photo("DdEuiJNERA1-3.jpg", "Costas do colete de couro caramelo, com franzido elástico na cintura"),
    lafort1: await photo("DfAf--jlign-1.jpg", "Look Lafort verde-oliva: regata e calça em tecido vazado com jaqueta sobre os ombros"),
    lafort2: await photo("DfAf--jlign-2.jpg", "Look Lafort verde-oliva com jaqueta, de frente"),
    lafort3: await photo("DfAf--jlign-3.jpg", "Regata e calça Lafort verde-oliva em tecido vazado"),
    loja: await photo("DdSBgFYEZtj-2.jpg", "Interior da Carmella: araras de madeira, sofá de couro e sapatos expostos em mesa de madeira", {
      left: 0,
      top: 250,
      width: 1230,
      height: 1640,
    }),
  };

  // 2. Peças (preços e tamanhos são de EXEMPLO)
  const base = { showPrice: true, status: "published" as const };
  const linho = await saveProduct(null, {
    ...base,
    name: "Conjunto Carmim em linho",
    description:
      "A versatilidade e a elegância do linho. Jaqueta curta com zíper dourado, capuz e punhos franzidos, e calça ampla com cós de elástico e cordão.",
    categoryId: conjuntos,
    priceCents: 89900,
    colors: ["Linho cru"],
    sizes: ["P", "M", "G"],
    occasions: ["dia-a-dia", "viagem"],
    styles: ["minimal", "boho"],
    isNew: true,
    isFeatured: true,
    sort: 1,
    imageIds: [P.linho1, P.linho2],
  });
  const saia = await saveProduct(null, {
    ...base,
    name: "Saia midi de couro caramelo",
    description: "O clássico que nunca perde a sofisticação. Saia midi de couro em tom caramelo, com fenda frontal.",
    categoryId: saias,
    priceCents: 129900,
    colors: ["Caramelo"],
    sizes: ["36", "38", "40", "42"],
    occasions: ["trabalho", "festa"],
    styles: ["classico"],
    isNew: true,
    isFeatured: false,
    sort: 2,
    imageIds: [P.saia1, P.saia3],
  });
  const blusa = await saveProduct(null, {
    ...base,
    name: "Blusa de seda frente única",
    description: "Seda off-white com gola alta e recorte americano. Combina com couro, alfaiataria e jeans.",
    categoryId: blusas,
    priceCents: 49900,
    colors: ["Off-white"],
    sizes: ["P", "M", "G"],
    occasions: ["trabalho", "festa"],
    styles: ["classico", "minimal"],
    isNew: false,
    isFeatured: false,
    sort: 3,
    imageIds: [P.saia2, P.saia3],
  });
  const couro = await saveProduct(null, {
    ...base,
    name: "Conjunto em couro Carol Rossato",
    description:
      "O luxo de um look que a gente ama. Colete de couro caramelo com gola, faixa na cintura e franzido nas costas, e calça reta do mesmo couro.",
    categoryId: conjuntos,
    priceCents: 289900,
    colors: ["Caramelo"],
    sizes: ["36", "38", "40"],
    occasions: ["trabalho", "festa"],
    styles: ["classico"],
    isNew: true,
    isFeatured: true,
    sort: 0,
    imageIds: [P.couro1, P.couro2, P.couro3],
  });
  const lafort = await saveProduct(null, {
    ...base,
    name: "Conjunto Lafort verde-oliva",
    description:
      "Corte impecável, tecido tecnológico e um tom sofisticado. Regata e calça em tecido vazado verde-oliva, com jaqueta do mesmo tom.",
    categoryId: conjuntos,
    priceCents: 159900,
    colors: ["Verde-oliva"],
    sizes: ["P", "M", "G"],
    occasions: ["trabalho", "viagem", "dia-a-dia"],
    styles: ["minimal", "boho"],
    isNew: true,
    isFeatured: false,
    sort: 4,
    imageIds: [P.lafort3, P.lafort1, P.lafort2],
  });

  // 3. Looks
  await saveLook(null, {
    title: "Couro e seda",
    description: "Saia midi de couro caramelo com blusa de seda frente única: o clássico que nunca perde a sofisticação.",
    mediaId: P.saia1,
    status: "published",
    sort: 0,
    productIds: [saia, blusa],
  });
  await saveLook(null, {
    title: "Tons de terra em couro",
    description: "Colete e calça em couro caramelo, para quem gosta de um look marcante sem exageros.",
    mediaId: P.couro1,
    status: "published",
    sort: 1,
    productIds: [couro],
  });
  await saveLook(null, {
    title: "Linho para os dias de sol",
    description: "Conjunto leve de linho cru, do passeio no centro à viagem de fim de semana.",
    mediaId: P.linho2,
    status: "published",
    sort: 2,
    productIds: [linho],
  });
  await saveLook(null, {
    title: "Verde-oliva Lafort",
    description: "Tecido tecnológico, corte impecável e um tom sofisticado.",
    mediaId: P.lafort1,
    status: "published",
    sort: 3,
    productIds: [lafort],
  });

  // 4. Dados da loja (para a apresentação: telefone fixo indicado pela cliente)
  const s = await getSettings();
  await saveSettings({
    ...s,
    whatsapp: { ...s.whatsapp, value: "555137231307", verified: true, source: "Bio do Instagram oficial; número indicado pela cliente (dez/2026)." },
    phone: { ...s.phone, value: "(51) 3723-1307", verified: true, source: "Número indicado pela cliente (dez/2026)." },
    address: { ...s.address, verified: true, source: "Perfil da Empresa no Google. Conferir com a Carmella na apresentação." },
    hours: { ...s.hours, verified: true, source: "Perfil da Empresa no Google. Conferir com a Carmella na apresentação." },
    shipping: { ...s.shipping, verified: true, source: "Bio do Instagram oficial. Conferir condições na apresentação." },
    heroTitle: "Menos é mais. E cada detalhe importa.",
    heroMediaId: P.couro1,
    aboutBody: s.aboutBody.replace(/^RASCUNHO[^\n]*\n\n/, ""),
    aboutApproved: true,
    aboutMediaIds: [P.loja],
    storeMediaIds: [P.loja],
  });

  // 5. Promoção de EXEMPLO (para mostrar a aba Promoções)
  const owner = await db.get<{ id: number }>("SELECT id FROM users ORDER BY id LIMIT 1");
  const now = new Date();
  const v = validatePromotion({
    title: "Especial de Natal",
    reason: "sazonal",
    reasonOther: "",
    showReason: true,
    discountType: "percent",
    percent: 15,
    conditions: "Válido até a véspera de Natal.",
    startsLocal: dateToStoreLocal(new Date(now.getTime() - 3600_000)),
    endsLocal: "2026-12-24T18:30",
    items: [
      { productId: linho, originalCents: 89900, promoCents: null },
      { productId: blusa, originalCents: 49900, promoCents: null },
    ],
  });
  if (!v.ok) throw new Error("Promoção de exemplo inválida: " + JSON.stringify(v.errors));
  await savePromotion(null, v.value, true, owner?.id ?? null);

  console.log("Apresentação montada: 5 peças, 4 looks, 1 foto da loja e 1 promoção de exemplo.");
  console.log("Lembrete: preços, tamanhos e a promoção são valores de exemplo.");
}

main().finally(closeDb);
