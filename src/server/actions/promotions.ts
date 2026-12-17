"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "../auth";
import { getProductsByIds } from "../catalog";
import {
  PromotionConflictError,
  changePromotionStatus,
  deletePromotionIfDraft,
  duplicatePromotion,
  savePromotion,
  type PromotionAction,
} from "../promotions";
import { validatePromotion, type PromotionDraft } from "@/lib/promotion-input";

export type SavePromotionResult = {
  ok: boolean;
  errors?: Record<string, string>;
  itemErrors?: Record<number, string>;
  message?: string;
  conflicts?: { promotionId: number; title: string; productNames: string[] }[];
};

function refreshPublic() {
  revalidatePath("/", "layout");
}

function sanitizeDraft(raw: PromotionDraft): PromotionDraft {
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
  return {
    title: String(raw?.title ?? "").slice(0, 200),
    reason: String(raw?.reason ?? ""),
    reasonOther: String(raw?.reasonOther ?? "").slice(0, 120),
    showReason: raw?.showReason === true,
    discountType: raw?.discountType === "fixed" ? "fixed" : "percent",
    percent: num(raw?.percent),
    conditions: String(raw?.conditions ?? "").slice(0, 1000),
    startsLocal: String(raw?.startsLocal ?? ""),
    endsLocal: String(raw?.endsLocal ?? ""),
    items: Array.isArray(raw?.items)
      ? raw.items.slice(0, 300).map((i) => ({
          productId: Number(i?.productId),
          originalCents: num(i?.originalCents),
          promoCents: num(i?.promoCents),
        }))
      : [],
  };
}

export async function savePromotionAction(id: number | null, rawDraft: PromotionDraft, publish: boolean): Promise<SavePromotionResult> {
  const user = await requireUser();
  const draft = sanitizeDraft(rawDraft);
  const result = validatePromotion(draft);
  if (!result.ok) return { ok: false, errors: result.errors, itemErrors: result.itemErrors, message: "Revise os campos destacados." };
  // As peças precisam existir (podem estar em rascunho no catálogo).
  const ids = result.value.items.map((i) => i.productId);
  const found = new Set((await getProductsByIds(ids, false)).map((p) => p.id));
  const missing = ids.filter((x) => !found.has(x));
  if (missing.length) return { ok: false, message: "Algumas peças selecionadas não existem mais. Atualize a página." };
  let newId: number;
  try {
    newId = await savePromotion(id, result.value, publish, user.id);
  } catch (e) {
    if (e instanceof PromotionConflictError) return { ok: false, message: e.message, conflicts: e.conflicts };
    throw e;
  }
  refreshPublic();
  redirect(`/admin/promocoes?ok=${publish ? "publicada" : "salva"}&id=${newId}`);
}

export type StatusResult = { ok: boolean; message?: string; conflicts?: SavePromotionResult["conflicts"] };

export async function promotionStatusAction(id: number, action: PromotionAction | "duplicate" | "delete"): Promise<StatusResult> {
  const user = await requireUser();
  try {
    if (action === "duplicate") {
      const nid = await duplicatePromotion(id, user.id);
      redirect(`/admin/promocoes/${nid}?duplicada=1`);
    }
    if (action === "delete") await deletePromotionIfDraft(id);
    else await changePromotionStatus(id, action);
  } catch (e) {
    if (e instanceof PromotionConflictError) return { ok: false, message: e.message, conflicts: e.conflicts };
    throw e;
  }
  refreshPublic();
  return { ok: true };
}
