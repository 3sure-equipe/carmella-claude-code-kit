import { getDb } from "./db";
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

export function listCategories(): Category[] {
  return getDb().prepare("SELECT id, name, slug, sort FROM categories ORDER BY sort, name").all() as Category[];
}

/** Promoções no ar agora, indexadas por peça (regra de não-empilhamento garante uma por peça). */
export function activePromosByProduct(now = new Date()): Map<number, ActivePromo> {
  const iso = now.toISOString();
  const rows = getDb()
    .prepare(
      `SELECT pi.product_id, pi.original_cents, pi.promo_cents, pi.percent,
              p.id AS promotion_id, p.title, p.ends_at, p.conditions, p.reason, p.reason_other, p.show_reason
         FROM promotion_items pi JOIN promotions p ON p.id = pi.promotion_id
        WHERE p.status = 'published' AND p.starts_at <= ? AND p.ends_at > ?
        ORDER BY p.starts_at DESC`,
    )
    .all(iso, iso) as Row[];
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


function hydrate(rows: Row[], opts: { withPromo?: boolean } = {}): Product[] {
  if (!rows.length) return [];
  const db = getDb();
  const ids = rows.map((r) => r.id as number);
  const imgRows = db
    .prepare(`SELECT product_id, media_id FROM product_images WHERE product_id IN (${ids.map(() => "?").join(",")}) ORDER BY sort`)
    .all(...ids) as { product_id: number; media_id: number }[];
  const media = getMedia(imgRows.map((r) => r.media_id));
  const cats = new Map(listCategories().map((c) => [c.id, c]));
  const promos = opts.withPromo === false ? new Map() : activePromosByProduct();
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

export function listPublishedProducts(f: ProductFilters = {}): Product[] {
  const where = ["p.status = 'published'"];
  const args: (string | number)[] = [];
  if (f.category) {
    where.push("c.slug = ?");
    args.push(f.category);
  }
  if (f.isNew) where.push("p.is_new = 1");
  if (f.featured) where.push("p.is_featured = 1");
  const rows = getDb()
    .prepare(
      `SELECT p.* FROM products p LEFT JOIN categories c ON c.id = p.category_id
        WHERE ${where.join(" AND ")} ORDER BY p.sort, p.created_at DESC`,
    )
    .all(...args) as Row[];
  let list = hydrate(rows);
  const norm = (s: string) => s.trim().toLowerCase();
  if (f.size) list = list.filter((p) => p.sizes.some((s) => norm(s) === norm(f.size!)));
  if (f.color) list = list.filter((p) => p.colors.some((s) => norm(s) === norm(f.color!)));
  if (f.occasion) list = list.filter((p) => p.occasions.includes(f.occasion!));
  if (f.style) list = list.filter((p) => p.styles.includes(f.style!));
  if (f.promo) list = list.filter((p) => p.promo);
  return f.limit ? list.slice(0, f.limit) : list;
}

/** Facetas existentes de fato no catálogo publicado (filtros só aparecem se houver dados). */
export function catalogFacets() {
  const all = listPublishedProducts();
  const uniq = (xs: string[]) => [...new Map(xs.map((x) => [x.trim().toLowerCase(), x.trim()])).values()].filter(Boolean);
  const usedCats = new Set(all.map((p) => p.categoryId));
  return {
    categories: listCategories().filter((c) => usedCats.has(c.id)),
    sizes: uniq(all.flatMap((p) => p.sizes)),
    colors: uniq(all.flatMap((p) => p.colors)).sort((a, b) => a.localeCompare(b, "pt-BR")),
    occasions: [...new Set(all.flatMap((p) => p.occasions))],
    styles: [...new Set(all.flatMap((p) => p.styles))],
    hasPromo: all.some((p) => p.promo),
    total: all.length,
  };
}

export function getPublishedProductBySlug(slug: string): Product | null {
  const row = getDb().prepare("SELECT * FROM products WHERE slug = ? AND status = 'published'").get(slug) as Row | undefined;
  return row ? hydrate([row])[0] : null;
}

export function getProductsByIds(ids: number[], publishedOnly = true): Product[] {
  if (!ids.length) return [];
  const rows = getDb()
    .prepare(
      `SELECT * FROM products WHERE id IN (${ids.map(() => "?").join(",")}) ${publishedOnly ? "AND status = 'published'" : ""}`,
    )
    .all(...ids) as Row[];
  const list = hydrate(rows);
  return ids.map((id) => list.find((p) => p.id === id)).filter((p): p is Product => !!p);
}

/* ------------------------------- Admin ------------------------------- */

export function adminListProducts(): Product[] {
  const rows = getDb()
    .prepare("SELECT * FROM products ORDER BY CASE status WHEN 'published' THEN 0 WHEN 'draft' THEN 1 ELSE 2 END, sort, created_at DESC")
    .all() as Row[];
  return hydrate(rows);
}

export function adminGetProduct(id: number): Product | null {
  const row = getDb().prepare("SELECT * FROM products WHERE id = ?").get(id) as Row | undefined;
  return row ? hydrate([row])[0] : null;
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

function uniqueSlug(table: "products" | "looks", base: string, exceptId?: number): string {
  const db = getDb();
  let slug = slugify(base);
  let n = 2;
  while (db.prepare(`SELECT id FROM ${table} WHERE slug = ? AND id != ?`).get(slug, exceptId ?? -1)) {
    slug = `${slugify(base)}-${n++}`;
  }
  return slug;
}

export function saveProduct(id: number | null, input: ProductInput): number {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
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
      const slug = uniqueSlug("products", input.name);
      const r = db
        .prepare(
          `INSERT INTO products (name, description, category_id, price_cents, show_price, colors, sizes, occasions, styles,
             is_new, is_featured, status, sort, slug) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        )
        .run(...vals, slug);
      pid = Number(r.lastInsertRowid);
    } else {
      db.prepare(
        `UPDATE products SET name=?, description=?, category_id=?, price_cents=?, show_price=?, colors=?, sizes=?, occasions=?,
           styles=?, is_new=?, is_featured=?, status=?, sort=?, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?`,
      ).run(...vals, id);
      pid = id;
    }
    db.prepare("DELETE FROM product_images WHERE product_id = ?").run(pid);
    const ins = db.prepare("INSERT OR IGNORE INTO product_images (product_id, media_id, sort) VALUES (?, ?, ?)");
    input.imageIds.forEach((mid, i) => ins.run(pid, mid, i));
    db.exec("COMMIT");
    return pid;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}

export function setProductStatus(id: number, status: ProductStatus) {
  getDb().prepare("UPDATE products SET status = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?").run(status, id);
}

/* ------------------------------ Categorias ----------------------------- */

export function saveCategory(id: number | null, name: string, sort: number) {
  const db = getDb();
  let slug = slugify(name);
  let n = 2;
  while (db.prepare("SELECT id FROM categories WHERE slug = ? AND id != ?").get(slug, id ?? -1)) slug = `${slugify(name)}-${n++}`;
  if (id == null) db.prepare("INSERT INTO categories (name, slug, sort) VALUES (?, ?, ?)").run(name, slug, sort);
  else db.prepare("UPDATE categories SET name = ?, slug = ?, sort = ? WHERE id = ?").run(name, slug, sort, id);
}

export function deleteCategory(id: number) {
  getDb().prepare("DELETE FROM categories WHERE id = ?").run(id);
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

function hydrateLooks(rows: Row[], publishedProductsOnly: boolean): Look[] {
  const db = getDb();
  const media = getMedia(rows.map((r) => r.media_id as number | null));
  return rows.map((r) => {
    const id = r.id as number;
    const productIds = (db.prepare("SELECT product_id FROM look_items WHERE look_id = ? ORDER BY sort").all(id) as {
      product_id: number;
    }[]).map((x) => x.product_id);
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
      products: getProductsByIds(productIds, publishedProductsOnly),
    };
  });
}

export function listPublishedLooks(): Look[] {
  const rows = getDb().prepare("SELECT * FROM looks WHERE status = 'published' ORDER BY sort, created_at DESC").all() as Row[];
  return hydrateLooks(rows, true).filter((l) => l.products.length > 0);
}

export function getPublishedLookBySlug(slug: string): Look | null {
  const row = getDb().prepare("SELECT * FROM looks WHERE slug = ? AND status = 'published'").get(slug) as Row | undefined;
  const look = row ? hydrateLooks([row], true)[0] : null;
  return look && look.products.length ? look : null;
}

export function looksForProduct(productId: number): Look[] {
  const rows = getDb()
    .prepare(
      `SELECT l.* FROM looks l JOIN look_items li ON li.look_id = l.id
        WHERE li.product_id = ? AND l.status = 'published' ORDER BY l.sort`,
    )
    .all(productId) as Row[];
  return hydrateLooks(rows, true).filter((l) => l.products.length > 1);
}

export function adminListLooks(): Look[] {
  return hydrateLooks(getDb().prepare("SELECT * FROM looks ORDER BY sort, created_at DESC").all() as Row[], false);
}

export function adminGetLook(id: number): Look | null {
  const row = getDb().prepare("SELECT * FROM looks WHERE id = ?").get(id) as Row | undefined;
  return row ? hydrateLooks([row], false)[0] : null;
}

export function saveLook(
  id: number | null,
  input: { title: string; description: string; mediaId: number | null; status: ProductStatus; sort: number; productIds: number[] },
): number {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    let lid: number;
    if (id == null) {
      const r = db
        .prepare("INSERT INTO looks (title, description, media_id, status, sort, slug) VALUES (?,?,?,?,?,?)")
        .run(input.title, input.description, input.mediaId, input.status, input.sort, uniqueSlug("looks", input.title));
      lid = Number(r.lastInsertRowid);
    } else {
      db.prepare(
        "UPDATE looks SET title=?, description=?, media_id=?, status=?, sort=?, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?",
      ).run(input.title, input.description, input.mediaId, input.status, input.sort, id);
      lid = id;
    }
    db.prepare("DELETE FROM look_items WHERE look_id = ?").run(lid);
    const ins = db.prepare("INSERT OR IGNORE INTO look_items (look_id, product_id, sort) VALUES (?, ?, ?)");
    input.productIds.forEach((pid, i) => ins.run(lid, pid, i));
    db.exec("COMMIT");
    return lid;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}

export function deleteLook(id: number) {
  getDb().prepare("DELETE FROM looks WHERE id = ?").run(id);
}
