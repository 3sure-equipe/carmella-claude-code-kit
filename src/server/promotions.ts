import { getDb } from "./db";
import { getProductsByIds, type Product } from "./catalog";
import type { ValidPromotion } from "@/lib/promotion-input";
import {
  effectiveStatus,
  findConflicts,
  reasonLabel,
  type ConflictCandidate,
  type EffectiveStatus,
  type StoredStatus,
} from "@/lib/promotion-rules";
import type { DiscountType } from "@/lib/pricing";

export type PromotionItem = { productId: number; originalCents: number; promoCents: number; percent: number };

export type Promotion = {
  id: number;
  title: string;
  reason: string;
  reasonOther: string;
  reasonLabel: string;
  showReason: boolean;
  discountType: DiscountType;
  percent: number | null;
  conditions: string;
  startsAt: string;
  endsAt: string;
  status: StoredStatus;
  effective: EffectiveStatus;
  items: PromotionItem[];
  createdAt: string;
  updatedAt: string;
};

type Row = Record<string, unknown>;

function hydrate(rows: Row[], now = new Date()): Promotion[] {
  const db = getDb();
  const itemStmt = db.prepare(
    "SELECT product_id, original_cents, promo_cents, percent FROM promotion_items WHERE promotion_id = ? ORDER BY rowid",
  );
  return rows.map((r) => {
    const base = {
      status: r.status as StoredStatus,
      startsAt: r.starts_at as string,
      endsAt: r.ends_at as string,
    };
    return {
      id: r.id as number,
      title: r.title as string,
      reason: r.reason as string,
      reasonOther: r.reason_other as string,
      reasonLabel: reasonLabel(r.reason as string, r.reason_other as string),
      showReason: !!r.show_reason,
      discountType: r.discount_type as DiscountType,
      percent: (r.percent as number | null) ?? null,
      conditions: r.conditions as string,
      ...base,
      effective: effectiveStatus(base, now),
      items: (itemStmt.all(r.id as number) as Row[]).map((i) => ({
        productId: i.product_id as number,
        originalCents: i.original_cents as number,
        promoCents: i.promo_cents as number,
        percent: i.percent as number,
      })),
      createdAt: r.created_at as string,
      updatedAt: r.updated_at as string,
    };
  });
}

export function listPromotions(): Promotion[] {
  return hydrate(getDb().prepare("SELECT * FROM promotions ORDER BY updated_at DESC").all() as Row[]);
}

export function getPromotion(id: number): Promotion | null {
  const row = getDb().prepare("SELECT * FROM promotions WHERE id = ?").get(id) as Row | undefined;
  return row ? hydrate([row])[0] : null;
}

/** Promoções no ar agora com suas peças publicadas (para o site). */
export function listActivePromotionsPublic(now = new Date()): (Promotion & { products: Product[] })[] {
  const iso = now.toISOString();
  const rows = getDb()
    .prepare("SELECT * FROM promotions WHERE status = 'published' AND starts_at <= ? AND ends_at > ? ORDER BY ends_at ASC")
    .all(iso, iso) as Row[];
  return hydrate(rows, now)
    .map((p) => ({ ...p, products: getProductsByIds(p.items.map((i) => i.productId)) }))
    .filter((p) => p.products.length > 0);
}

function conflictCandidates(): ConflictCandidate[] {
  return listPromotions().map((p) => ({
    id: p.id,
    title: p.title,
    status: p.status,
    startsAt: p.startsAt,
    endsAt: p.endsAt,
    productIds: p.items.map((i) => i.productId),
  }));
}

export class PromotionConflictError extends Error {
  constructor(
    message: string,
    public conflicts: { promotionId: number; title: string; productNames: string[] }[],
  ) {
    super(message);
  }
}

function assertNoConflicts(target: { id?: number | null; startsAt: string; endsAt: string; productIds: number[] }) {
  const conflicts = findConflicts(target, conflictCandidates());
  if (!conflicts.length) return;
  const names = new Map(getProductsByIds([...new Set(conflicts.flatMap((c) => c.productIds))], false).map((p) => [p.id, p.name]));
  throw new PromotionConflictError(
    "Algumas peças já estão em outra promoção publicada no mesmo período. Uma peça só pode ter um desconto por vez.",
    conflicts.map((c) => ({ promotionId: c.promotionId, title: c.title, productNames: c.productIds.map((id) => names.get(id) ?? `#${id}`) })),
  );
}

export function savePromotion(id: number | null, v: ValidPromotion, publish: boolean, userId: number | null): number {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const current = id != null ? getPromotion(id) : null;
    if (id != null && !current) throw new Error("Promoção não encontrada.");
    // Ao salvar uma promoção que já está publicada, ela continua publicada.
    const status: StoredStatus = publish ? "published" : current?.status === "published" ? "published" : current?.status === "paused" ? "paused" : "draft";
    if (status === "published") {
      if (new Date(v.endsAt).getTime() <= Date.now()) {
        throw new PromotionConflictError("O término já passou. Ajuste as datas para publicar.", []);
      }
      assertNoConflicts({ id, startsAt: v.startsAt, endsAt: v.endsAt, productIds: v.items.map((i) => i.productId) });
    }
    const cols = [
      v.title,
      v.reason,
      v.reasonOther,
      v.showReason ? 1 : 0,
      v.discountType,
      v.percent,
      v.conditions,
      v.startsAt,
      v.endsAt,
      status,
    ];
    let pid: number;
    if (id == null) {
      const r = db
        .prepare(
          `INSERT INTO promotions (title, reason, reason_other, show_reason, discount_type, percent, conditions, starts_at, ends_at, status, created_by)
           VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
        )
        .run(...cols, userId);
      pid = Number(r.lastInsertRowid);
    } else {
      db.prepare(
        `UPDATE promotions SET title=?, reason=?, reason_other=?, show_reason=?, discount_type=?, percent=?, conditions=?,
           starts_at=?, ends_at=?, status=?, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?`,
      ).run(...cols, id);
      pid = id;
    }
    db.prepare("DELETE FROM promotion_items WHERE promotion_id = ?").run(pid);
    const ins = db.prepare(
      "INSERT INTO promotion_items (promotion_id, product_id, original_cents, promo_cents, percent) VALUES (?,?,?,?,?)",
    );
    for (const it of v.items) ins.run(pid, it.productId, it.originalCents, it.promoCents, it.percent);
    db.exec("COMMIT");
    return pid;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}

export type PromotionAction = "publish" | "pause" | "resume" | "end";

export function changePromotionStatus(id: number, action: PromotionAction): void {
  const p = getPromotion(id);
  if (!p) throw new Error("Promoção não encontrada.");
  let next: StoredStatus;
  switch (action) {
    case "publish":
    case "resume":
      if (p.status === "ended") throw new PromotionConflictError("Promoção encerrada não volta ao ar. Use “Duplicar” para criar uma nova.", []);
      if (new Date(p.endsAt).getTime() <= Date.now()) {
        throw new PromotionConflictError("O período desta promoção já terminou. Edite as datas antes de publicar.", []);
      }
      if (!p.items.length) throw new PromotionConflictError("Selecione ao menos uma peça antes de publicar.", []);
      assertNoConflicts({ id, startsAt: p.startsAt, endsAt: p.endsAt, productIds: p.items.map((i) => i.productId) });
      next = "published";
      break;
    case "pause":
      if (p.status !== "published") throw new PromotionConflictError("Só é possível pausar uma promoção publicada.", []);
      next = "paused";
      break;
    case "end":
      next = "ended";
      break;
  }
  getDb()
    .prepare("UPDATE promotions SET status = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?")
    .run(next, id);
}

/** Cria uma cópia em rascunho (sem datas conflitantes publicadas). */
export function duplicatePromotion(id: number, userId: number | null): number {
  const p = getPromotion(id);
  if (!p) throw new Error("Promoção não encontrada.");
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const r = db
      .prepare(
        `INSERT INTO promotions (title, reason, reason_other, show_reason, discount_type, percent, conditions, starts_at, ends_at, status, created_by)
         VALUES (?,?,?,?,?,?,?,?,?,'draft',?)`,
      )
      .run(`${p.title} (cópia)`.slice(0, 90), p.reason, p.reasonOther, p.showReason ? 1 : 0, p.discountType, p.percent, p.conditions, p.startsAt, p.endsAt, userId);
    const nid = Number(r.lastInsertRowid);
    const ins = db.prepare(
      "INSERT INTO promotion_items (promotion_id, product_id, original_cents, promo_cents, percent) VALUES (?,?,?,?,?)",
    );
    for (const it of p.items) ins.run(nid, it.productId, it.originalCents, it.promoCents, it.percent);
    db.exec("COMMIT");
    return nid;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}

/** Apaga de vez — só rascunhos. As demais são encerradas para manter histórico. */
export function deletePromotionIfDraft(id: number): void {
  const p = getPromotion(id);
  if (!p) return;
  if (p.status !== "draft") throw new PromotionConflictError("Somente rascunhos podem ser apagados. Encerre a promoção para manter o histórico.", []);
  getDb().prepare("DELETE FROM promotions WHERE id = ?").run(id);
}
