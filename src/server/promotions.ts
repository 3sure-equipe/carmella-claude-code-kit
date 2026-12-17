import { getDb, NOW_ISO, tx } from "./db";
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

/** Trava usada para serializar verificação de conflito + gravação de promoções. */
const PROMO_LOCK = 7031002;

async function hydrate(rows: Row[], now = new Date()): Promise<Promotion[]> {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id as number);
  const items = await (await getDb()).all(
    `SELECT promotion_id, product_id, original_cents, promo_cents, percent FROM promotion_items
      WHERE promotion_id IN (${ids.map(() => "?").join(",")}) ORDER BY sort`,
    ...ids,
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
      items: items
        .filter((i) => i.promotion_id === r.id)
        .map((i) => ({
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

export async function listPromotions(): Promise<Promotion[]> {
  return hydrate(await (await getDb()).all("SELECT * FROM promotions ORDER BY updated_at DESC"));
}

export async function getPromotion(id: number): Promise<Promotion | null> {
  const row = await (await getDb()).get("SELECT * FROM promotions WHERE id = ?", id);
  return row ? (await hydrate([row]))[0] : null;
}

/** Promoções no ar agora com suas peças publicadas (para o site). */
export async function listActivePromotionsPublic(now = new Date()): Promise<(Promotion & { products: Product[] })[]> {
  const iso = now.toISOString();
  const rows = await (await getDb()).all(
    "SELECT * FROM promotions WHERE status = 'published' AND starts_at <= ? AND ends_at > ? ORDER BY ends_at ASC",
    iso,
    iso,
  );
  const list = await Promise.all(
    (await hydrate(rows, now)).map(async (p) => ({ ...p, products: await getProductsByIds(p.items.map((i) => i.productId)) })),
  );
  return list.filter((p) => p.products.length > 0);
}

async function conflictCandidates(): Promise<ConflictCandidate[]> {
  return (await listPromotions()).map((p) => ({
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

async function assertNoConflicts(target: { id?: number | null; startsAt: string; endsAt: string; productIds: number[] }) {
  const conflicts = findConflicts(target, await conflictCandidates());
  if (!conflicts.length) return;
  const names = new Map((await getProductsByIds([...new Set(conflicts.flatMap((c) => c.productIds))], false)).map((p) => [p.id, p.name]));
  throw new PromotionConflictError(
    "Algumas peças já estão em outra promoção publicada no mesmo período. Uma peça só pode ter um desconto por vez.",
    conflicts.map((c) => ({ promotionId: c.promotionId, title: c.title, productNames: c.productIds.map((id) => names.get(id) ?? `#${id}`) })),
  );
}

export async function savePromotion(id: number | null, v: ValidPromotion, publish: boolean, userId: number | null): Promise<number> {
  return tx(
    async (db) => {
      const current = id != null ? await getPromotion(id) : null;
      if (id != null && !current) throw new Error("Promoção não encontrada.");
      // Ao salvar uma promoção que já está publicada, ela continua publicada.
      const status: StoredStatus = publish ? "published" : current?.status === "published" ? "published" : current?.status === "paused" ? "paused" : "draft";
      if (status === "published") {
        if (new Date(v.endsAt).getTime() <= Date.now()) {
          throw new PromotionConflictError("O término já passou. Ajuste as datas para publicar.", []);
        }
        await assertNoConflicts({ id, startsAt: v.startsAt, endsAt: v.endsAt, productIds: v.items.map((i) => i.productId) });
      }
      const cols = [v.title, v.reason, v.reasonOther, v.showReason ? 1 : 0, v.discountType, v.percent, v.conditions, v.startsAt, v.endsAt, status];
      let pid: number;
      if (id == null) {
        const r = await db.get<{ id: number }>(
          `INSERT INTO promotions (title, reason, reason_other, show_reason, discount_type, percent, conditions, starts_at, ends_at, status, created_by)
           VALUES (?,?,?,?,?,?,?,?,?,?,?) RETURNING id`,
          ...cols,
          userId,
        );
        pid = r!.id;
      } else {
        await db.run(
          `UPDATE promotions SET title=?, reason=?, reason_other=?, show_reason=?, discount_type=?, percent=?, conditions=?,
             starts_at=?, ends_at=?, status=?, updated_at=${NOW_ISO} WHERE id=?`,
          ...cols,
          id,
        );
        pid = id;
      }
      await db.run("DELETE FROM promotion_items WHERE promotion_id = ?", pid);
      for (const [i, it] of v.items.entries()) {
        await db.run(
          "INSERT INTO promotion_items (promotion_id, product_id, original_cents, promo_cents, percent, sort) VALUES (?,?,?,?,?,?)",
          pid,
          it.productId,
          it.originalCents,
          it.promoCents,
          it.percent,
          i,
        );
      }
      return pid;
    },
    { lock: PROMO_LOCK },
  );
}

export type PromotionAction = "publish" | "pause" | "resume" | "end";

export async function changePromotionStatus(id: number, action: PromotionAction): Promise<void> {
  await tx(
    async (db) => {
      const p = await getPromotion(id);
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
          await assertNoConflicts({ id, startsAt: p.startsAt, endsAt: p.endsAt, productIds: p.items.map((i) => i.productId) });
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
      await db.run(`UPDATE promotions SET status = ?, updated_at = ${NOW_ISO} WHERE id = ?`, next, id);
    },
    { lock: PROMO_LOCK },
  );
}

/** Cria uma cópia em rascunho (sem datas conflitantes publicadas). */
export async function duplicatePromotion(id: number, userId: number | null): Promise<number> {
  return tx(async (db) => {
    const p = await getPromotion(id);
    if (!p) throw new Error("Promoção não encontrada.");
    const r = await db.get<{ id: number }>(
      `INSERT INTO promotions (title, reason, reason_other, show_reason, discount_type, percent, conditions, starts_at, ends_at, status, created_by)
       VALUES (?,?,?,?,?,?,?,?,?,'draft',?) RETURNING id`,
      `${p.title} (cópia)`.slice(0, 90),
      p.reason,
      p.reasonOther,
      p.showReason ? 1 : 0,
      p.discountType,
      p.percent,
      p.conditions,
      p.startsAt,
      p.endsAt,
      userId,
    );
    const nid = r!.id;
    for (const [i, it] of p.items.entries()) {
      await db.run(
        "INSERT INTO promotion_items (promotion_id, product_id, original_cents, promo_cents, percent, sort) VALUES (?,?,?,?,?,?)",
        nid,
        it.productId,
        it.originalCents,
        it.promoCents,
        it.percent,
        i,
      );
    }
    return nid;
  });
}

/** Apaga de vez — só rascunhos. As demais são encerradas para manter histórico. */
export async function deletePromotionIfDraft(id: number): Promise<void> {
  const p = await getPromotion(id);
  if (!p) return;
  if (p.status !== "draft") throw new PromotionConflictError("Somente rascunhos podem ser apagados. Encerre a promoção para manter o histórico.", []);
  await (await getDb()).run("DELETE FROM promotions WHERE id = ?", id);
}
