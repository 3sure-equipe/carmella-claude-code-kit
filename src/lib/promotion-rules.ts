/**
 * Regras de status e conflito das promoções (sem acesso a banco).
 *
 * Status gravado:   draft | published | paused | ended
 * Status efetivo:   rascunho | agendada | ativa | pausada | encerrada | expirada
 *  - "agendada" = publicada, mas o início ainda não chegou.
 *  - "expirada" = publicada, mas o fim já passou (nunca aparece como ativa).
 */

export type StoredStatus = "draft" | "published" | "paused" | "ended";
export type EffectiveStatus = "draft" | "scheduled" | "active" | "paused" | "ended" | "expired";

export const REASONS = [
  { value: "troca_colecao", label: "Troca de coleção" },
  { value: "ultimas_pecas", label: "Últimas peças" },
  { value: "sazonal", label: "Ação sazonal / data especial" },
  { value: "condicao_especial", label: "Condição especial" },
  { value: "campanha", label: "Campanha da loja" },
  { value: "outro", label: "Outro" },
] as const;
export type ReasonValue = (typeof REASONS)[number]["value"];

export function reasonLabel(value: string, other?: string | null): string {
  if (value === "outro" && other?.trim()) return other.trim();
  return REASONS.find((r) => r.value === value)?.label ?? "Outro";
}

export const STATUS_LABEL: Record<EffectiveStatus, string> = {
  draft: "Rascunho",
  scheduled: "Agendada",
  active: "No ar",
  paused: "Pausada",
  ended: "Encerrada",
  expired: "Expirada",
};

export function effectiveStatus(
  p: { status: StoredStatus; startsAt: string; endsAt: string },
  now: Date = new Date(),
): EffectiveStatus {
  if (p.status === "draft") return "draft";
  if (p.status === "paused") return "paused";
  if (p.status === "ended") return "ended";
  const t = now.getTime();
  if (t < new Date(p.startsAt).getTime()) return "scheduled";
  if (t >= new Date(p.endsAt).getTime()) return "expired";
  return "active";
}

export function isPubliclyVisible(p: { status: StoredStatus; startsAt: string; endsAt: string }, now = new Date()) {
  return effectiveStatus(p, now) === "active";
}

/** Intervalos [a1,a2) e [b1,b2) se sobrepõem? */
export function rangesOverlap(a1: string, a2: string, b1: string, b2: string): boolean {
  return new Date(a1).getTime() < new Date(b2).getTime() && new Date(b1).getTime() < new Date(a2).getTime();
}

export type ConflictCandidate = {
  id: number;
  title: string;
  status: StoredStatus;
  startsAt: string;
  endsAt: string;
  productIds: number[];
};

/**
 * Regra explícita: uma peça só pode estar em UMA promoção publicada por vez
 * (períodos sobrepostos). Rascunhos, pausadas e encerradas não conflitam,
 * mas a checagem é refeita ao publicar ou retomar.
 */
export function findConflicts(
  target: { id?: number | null; startsAt: string; endsAt: string; productIds: number[] },
  others: ConflictCandidate[],
  now: Date = new Date(),
): { promotionId: number; title: string; productIds: number[] }[] {
  const mine = new Set(target.productIds);
  const out: { promotionId: number; title: string; productIds: number[] }[] = [];
  for (const o of others) {
    if (target.id != null && o.id === target.id) continue;
    if (o.status !== "published") continue;
    if (new Date(o.endsAt).getTime() <= now.getTime()) continue; // já expirou
    if (!rangesOverlap(target.startsAt, target.endsAt, o.startsAt, o.endsAt)) continue;
    const shared = o.productIds.filter((id) => mine.has(id));
    if (shared.length) out.push({ promotionId: o.id, title: o.title, productIds: shared });
  }
  return out;
}
