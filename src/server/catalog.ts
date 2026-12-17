import { getDb, NOW_ISO, tx, type Db } from "./db";
import { getMedia, type Media } from "./media";
import { slugify } from "@/lib/slug";
import { reasonLabel as reasonText } from "@/lib/promotion-rules";

export type ProductStatus = "draft" | "published" | "archived";

export type Category = { id: number; name: string; slug: string; sort: number };

export type ActivePromo = {
  promotionId: number;
  title: string;
  originalCents: number;
  promoCents: number;
  percent: number;
  endsAt: string;
  conditions: string;
  reasonLabel: string | null;
};

export type Product = {
  id: number;
  slug: string;
  ref: string; // identificador curto para conversas no WhatsApp
  name: string;
  description: string;
  categoryId: number | null;
  category: Category | null;
  priceCents: number | null;
  showPrice: boolean;
  colors: string[];
  sizes: string[];
  occasions: string[];
  styles: string[];
  isNew: boolean;
  isFeatured: boolean;
  isDemo: boolean;
  status: ProductStatus;
  sort: number;
  images: Media[];
  promo: ActivePromo | null;
  updatedAt: string;
};

type Row = Record<string, unknown>;

export const productRef = (id: number) => `C${String(id).padStart(4, "0")}`;

function parseList(v: unknown): string[] {
  try {
    const x = JSON.parse(String(v ?? "[]"));
    return Array.isArray(x) ? x.map(String) : [];
  } catch {
    return [];
  }
}

export async function listCategories(): Promise<Category[]> {
  return (await getDb()).all<Category>("SELECT id, name, slug, sort FROM categories ORDER BY sort, name");
}

/** Promoções no ar agora, indexadas por peça (regra de não-empilhamento garante uma por peça). */
export async function activePromosByProduct(now = new Date()): Promise<Map<number, ActivePromo>> {
  const iso = now.toISOString();
  const rows = await (await getDb())
    .all(
      `SELECT pi.product_id, pi.original_cents, pi.promo_cents, pi.percent,
              p.id AS promotion_id, p.title, p.ends_at, p.conditions, p.reason, p.reason_other, p.show_reason
         FROM promotion_items pi JOIN promotions p ON p.id = pi.promotion_id
        WHERE p.status = 'published' AND p.starts_at <= ? AND p.ends_at > ?
        ORDER BY p.starts_at DESC`,
      iso,
      iso,
    );
  const map = new Map<number, ActivePromo>();
  for (const r of rows) {
    const pid = r.product_id as number;
    if (map.has(pid)) continue;
    map.set(pid, {
      promotionId: r.promotion_id as number,
      title: r.title as string,
      originalCents: r.original_cents as number,
      promoCents: r.promo_cents as number,
      percent: r.percent as number,
      endsAt: r.ends_at as string,
      conditions: r.conditions as string,
      reasonLabel: r.show_reason ? reasonText(r.reason as string, r.reason_other as string) : null,
    });
  }
  return map;
}


async function hydrate(rows: Row[], opts: { withPromo?: boolean } = {}): Promise<Product[]> {
  if (!rows.length) return [];
  const db = await getDb();
  const ids = rows.map((r) => r.id as number);
  const imgRows = await db.all<{ product_id: number; media_id: number }>(
    `SELECT product_id, media_id FROM product_images WHERE product_id IN (${ids.map(() => "?").join(",")}) ORDER BY sort`,
    ...ids,
  );
  const media = await getMedia(imgRows.map((r) => r.media_id));
  const cats = new Map((await listCategories()).map((c) => [c.id, c]));
  const promos = opts.withPromo === false ? new Map<number, ActivePromo>() : await activePromosByProduct();
  return rows.map((r) => {
    const id = r.id as number;
    return {
      id,
      slug: r.slug as string,
      ref: productRef(id),
      name: r.name as string,
      description: r.description as string,
      categoryId: (r.category_id as number | null) ?? null,
      category: cats.get(r.category_id as number) ?? null,
      priceCents: (r.price_cents as number | null) ?? null,
      showPrice: !!r.show_price,
      colors: parseList(r.colors),
      sizes: parseList(r.sizes),
      occasions: parseList(r.occasions),
      styles: parseList(r.styles),
      isNew: !!r.is_new,
      isFeatured: !!r.is_featured,
      isDemo: !!r.is_demo,
      status: r.status as ProductStatus,
      sort: r.sort as number,
      images: imgRows.filter((i) => i.product_id === id).map((i) => media.get(i.media_id)).filter((m): m is Media => !!m),
      promo: promos.get(id) ?? null,
      updatedAt: r.updated_at as string,
    };
  });
}

export type ProductFilters = {
  category?: string;
  size?: string;
  color?: string;
  occasion?: string;
  style?: string;
  promo?: boolean;
  isNew?: boolean;
  featured?: boolean;
  limit?: number;
};

export async function listPublishedProducts(f: ProductFilters = {}): Promise<Product[]> {
  const where = ["p.status = 'published'"];
  const args: (string | number)[] = [];
  if (f.category) {
    where.push("c.slug = ?");
    args.push(f.category);
  }
  if (f.isNew) where.push("p.is_new = 1");
  if (f.featured) where.push("p.is_featured = 1");
  const rows = await (await getDb()).all(
    `SELECT p.* FROM products p LEFT JOIN categories c ON c.id = p.category_id
      WHERE ${where.join(" AND ")} ORDER BY p.sort, p.created_at DESC`,
    ...args,
  );
  let list = await hydrate(rows);
  const norm = (s: string) => s.trim().toLowerCase();
  if (f.size) list = list.filter((p) => p.sizes.some((s) => norm(s) === norm(f.size!)));
  if (f.color) list = list.filter((p) => p.colors.some((s) => norm(s) === norm(f.color!)));
  if (f.occasion) list = list.filter((p) => p.occasions.includes(f.occasion!));
  if (f.style) list = list.filter((p) => p.styles.includes(f.style!));
  if (f.promo) list = list.filter((p) => p.promo);
  return f.limit ? list.slice(0, f.limit) : list;
}

/** Facetas existentes de fato no catálogo publicado (filtros só aparecem se houver dados). */
export async function catalogFacets() {
  const all = await listPublishedProducts();
  const uniq = (xs: string[]) => [...new Map(xs.map((x) => [x.trim().toLowerCase(), x.trim()])).values()].filter(Boolean);
  const usedCats = new Set(all.map((p) => p.categoryId));
  return {
    categories: (await listCategories()).filter((c) => usedCats.has(c.id)),
    sizes: uniq(all.flatMap((p) => p.sizes)),
    colors: uniq(all.flatMap((p) => p.colors)).sort((a, b) => a.localeCompare(b, "pt-BR")),
    occasions: [...new Set(all.flatMap((p) => p.occasions))],
    styles: [...new Set(all.flatMap((p) => p.styles))],
    hasPromo: all.some((p) => p.promo),
    total: all.length,
  };
}

export async function getPublishedProductBySlug(slug: string): Promise<Product | null> {
  const row = await (await getDb()).get("SELECT * FROM products WHERE slug = ? AND status = 'published'", slug);
  return row ? (await hydrate([row]))[0] : null;
}

export async function getProductsByIds(ids: number[], publishedOnly = true): Promise<Product[]> {
  ids = ids.filter((x) => Number.isInteger(x));
  if (!ids.length) return [];
  const rows = await (await getDb()).all(
    `SELECT * FROM products WHERE id IN (${ids.map(() => "?").join(",")}) ${publishedOnly ? "AND status = 'published'" : ""}`,
    ...ids,
  );
  const list = await hydrate(rows);
  return ids.map((id) => list.find((p) => p.id === id)).filter((p): p is Product => !!p);
}

/* ------------------------------- Admin ------------------------------- */

export async function adminListProducts(): Promise<Product[]> {
  const rows = await (await getDb()).all(
    "SELECT * FROM products ORDER BY CASE status WHEN 'published' THEN 0 WHEN 'draft' THEN 1 ELSE 2 END, sort, created_at DESC",
  );
  return hydrate(rows);
}

export async function adminGetProduct(id: number): Promise<Product | null> {
  const row = await (await getDb()).get("SELECT * FROM products WHERE id = ?", id);
  return row ? (await hydrate([row]))[0] : null;
}

export type ProductInput = {
  name: string;
  description: string;
  categoryId: number | null;
  priceCents: number | null;
  showPrice: boolean;
  colors: string[];
  sizes: string[];
  occasions: string[];
  styles: string[];
  isNew: boolean;
  isFeatured: boolean;
  status: ProductStatus;
  sort: number;
  imageIds: number[];
};

async function uniqueSlug(db: Db, table: "products" | "looks" | "categories", base: string, exceptId?: number): Promise<string> {
  let slug = slugify(base);
  let n = 2;
  while (await db.get(`SELECT id FROM ${table} WHERE slug = ? AND id != ?`, slug, exceptId ?? -1)) {
    slug = `${slugify(base)}-${n++}`;
  }
  return slug;
}

export async function saveProduct(id: number | null, input: ProductInput): Promise<number> {
  return tx(async (db) => {
    const vals = [
      input.name,
      input.description,
      input.categoryId,
      input.priceCents,
      input.showPrice ? 1 : 0,
      JSON.stringify(input.colors),
      JSON.stringify(input.sizes),
      JSON.stringify(input.occasions),
      JSON.stringify(input.styles),
      input.isNew ? 1 : 0,
      input.isFeatured ? 1 : 0,
      input.status,
      input.sort,
    ];
    let pid: number;
    if (id == null) {
      const slug = await uniqueSlug(db, "products", input.name);
      const r = await db.get<{ id: number }>(
        `INSERT INTO products (name, description, category_id, price_cents, show_price, colors, sizes, occasions, styles,
           is_new, is_featured, status, sort, slug) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?) RETURNING id`,
        ...vals,
        slug,
      );
      pid = r!.id;
    } else {
      await db.run(
        `UPDATE products SET name=?, description=?, category_id=?, price_cents=?, show_price=?, colors=?, sizes=?, occasions=?,
           styles=?, is_new=?, is_featured=?, status=?, sort=?, updated_at=${NOW_ISO} WHERE id=?`,
        ...vals,
        id,
      );
      pid = id;
    }
    await db.run("DELETE FROM product_images WHERE product_id = ?", pid);
    for (const [i, mid] of input.imageIds.entries()) {
      await db.run("INSERT INTO product_images (product_id, media_id, sort) VALUES (?, ?, ?) ON CONFLICT DO NOTHING", pid, mid, i);
    }
    return pid;
  });
}

export async function setProductStatus(id: number, status: ProductStatus) {
  await (await getDb()).run(`UPDATE products SET status = ?, updated_at = ${NOW_ISO} WHERE id = ?`, status, id);
}

/* ------------------------------ Categorias ----------------------------- */

export async function saveCategory(id: number | null, name: string, sort: number) {
  const db = await getDb();
  const slug = await uniqueSlug(db, "categories", name, id ?? undefined);
  if (id == null) await db.run("INSERT INTO categories (name, slug, sort) VALUES (?, ?, ?)", name, slug, sort);
  else await db.run("UPDATE categories SET name = ?, slug = ?, sort = ? WHERE id = ?", name, slug, sort, id);
}

export async function deleteCategory(id: number) {
  await (await getDb()).run("DELETE FROM categories WHERE id = ?", id);
}

/* --------------------------------- Looks -------------------------------- */

export type Look = {
  id: number;
  slug: string;
  title: string;
  description: string;
  mediaId: number | null;
  media: Media | null;
  status: ProductStatus;
  isDemo: boolean;
  sort: number;
  productIds: number[];
  products: Product[];
};

async function hydrateLooks(rows: Row[], publishedProductsOnly: boolean): Promise<Look[]> {
  if (!rows.length) return [];
  const db = await getDb();
  const media = await getMedia(rows.map((r) => r.media_id as number | null));
  const ids = rows.map((r) => r.id as number);
  const items = await db.all<{ look_id: number; product_id: number }>(
    `SELECT look_id, product_id FROM look_items WHERE look_id IN (${ids.map(() => "?").join(",")}) ORDER BY sort`,
    ...ids,
  );
  const products = new Map((await getProductsByIds([...new Set(items.map((i) => i.product_id))], publishedProductsOnly)).map((p) => [p.id, p]));
  return rows.map((r) => {
    const id = r.id as number;
    const productIds = items.filter((i) => i.look_id === id).map((i) => i.product_id);
    return {
      id,
      slug: r.slug as string,
      title: r.title as string,
      description: r.description as string,
      mediaId: (r.media_id as number | null) ?? null,
      media: media.get(r.media_id as number) ?? null,
      status: r.status as ProductStatus,
      isDemo: !!r.is_demo,
      sort: r.sort as number,
      productIds,
      products: productIds.map((pid) => products.get(pid)).filter((p): p is Product => !!p),
    };
  });
}

export async function listPublishedLooks(): Promise<Look[]> {
  const rows = await (await getDb()).all("SELECT * FROM looks WHERE status = 'published' ORDER BY sort, created_at DESC");
  return (await hydrateLooks(rows, true)).filter((l) => l.products.length > 0);
}

export async function getPublishedLookBySlug(slug: string): Promise<Look | null> {
  const row = await (await getDb()).get("SELECT * FROM looks WHERE slug = ? AND status = 'published'", slug);
  const look = row ? (await hydrateLooks([row], true))[0] : null;
  return look && look.products.length ? look : null;
}

export async function looksForProduct(productId: number): Promise<Look[]> {
  const rows = await (await getDb()).all(
    `SELECT l.* FROM looks l JOIN look_items li ON li.look_id = l.id
      WHERE li.product_id = ? AND l.status = 'published' ORDER BY l.sort`,
    productId,
  );
  return (await hydrateLooks(rows, true)).filter((l) => l.products.length > 1);
}

export async function adminListLooks(): Promise<Look[]> {
  return hydrateLooks(await (await getDb()).all("SELECT * FROM looks ORDER BY sort, created_at DESC"), false);
}

export async function adminGetLook(id: number): Promise<Look | null> {
  const row = await (await getDb()).get("SELECT * FROM looks WHERE id = ?", id);
  return row ? (await hydrateLooks([row], false))[0] : null;
}

export async function saveLook(
  id: number | null,
  input: { title: string; description: string; mediaId: number | null; status: ProductStatus; sort: number; productIds: number[] },
): Promise<number> {
  return tx(async (db) => {
    let lid: number;
    if (id == null) {
      const slug = await uniqueSlug(db, "looks", input.title);
      const r = await db.get<{ id: number }>(
        "INSERT INTO looks (title, description, media_id, status, sort, slug) VALUES (?,?,?,?,?,?) RETURNING id",
        input.title,
        input.description,
        input.mediaId,
        input.status,
        input.sort,
        slug,
      );
      lid = r!.id;
    } else {
      await db.run(
        `UPDATE looks SET title=?, description=?, media_id=?, status=?, sort=?, updated_at=${NOW_ISO} WHERE id=?`,
        input.title,
        input.description,
        input.mediaId,
        input.status,
        input.sort,
        id,
      );
      lid = id;
    }
    await db.run("DELETE FROM look_items WHERE look_id = ?", lid);
    for (const [i, pid] of input.productIds.entries()) {
      await db.run("INSERT INTO look_items (look_id, product_id, sort) VALUES (?, ?, ?) ON CONFLICT DO NOTHING", lid, pid, i);
    }
    return lid;
  });
}

export async function deleteLook(id: number) {
  await (await getDb()).run("DELETE FROM looks WHERE id = ?", id);
}
