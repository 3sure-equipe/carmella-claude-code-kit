/**
 * Datas no fuso da loja (America/Sao_Paulo). No banco gravamos sempre ISO UTC.
 * Inputs do painel usam o formato de <input type="datetime-local"> ("2026-12-20T09:00"),
 * interpretado como horário de Brasília.
 */

export const STORE_TZ = "America/Sao_Paulo";

const partsFmt = new Intl.DateTimeFormat("en-US", {
  timeZone: STORE_TZ,
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

function zonedParts(date: Date) {
  const out: Record<string, number> = {};
  for (const p of partsFmt.formatToParts(date)) {
    if (p.type !== "literal") out[p.type] = Number(p.value);
  }
  return out as { year: number; month: number; day: number; hour: number; minute: number; second: number };
}

/** Diferença (ms) entre o relógio local da loja e UTC naquele instante. */
function tzOffsetMs(date: Date): number {
  const p = zonedParts(date);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

const LOCAL_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/;

/** "2026-12-20T09:00" (horário de Brasília) → Date (instante UTC). null se inválido. */
export function storeLocalToDate(local: string | null | undefined): Date | null {
  if (!local) return null;
  const m = LOCAL_RE.exec(local.trim());
  if (!m) return null;
  const [, y, mo, d, h, mi, s] = m;
  const guess = Date.UTC(+y, +mo - 1, +d, +h, +mi, s ? +s : 0);
  if (Number.isNaN(guess)) return null;
  // Duas iterações resolvem bordas de mudança de offset.
  let ts = guess - tzOffsetMs(new Date(guess));
  ts = guess - tzOffsetMs(new Date(ts));
  const check = zonedParts(new Date(ts));
  if (check.year !== +y || check.month !== +mo || check.day !== +d) return null;
  return new Date(ts);
}

/** Date/ISO → "2026-12-20T09:00" no horário da loja (para preencher inputs). */
export function dateToStoreLocal(value: Date | string | null | undefined): string {
  if (!value) return "";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  const p = zonedParts(date);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${p.year}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}`;
}

const displayFmt = new Intl.DateTimeFormat("pt-BR", {
  timeZone: STORE_TZ,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
const dayFmt = new Intl.DateTimeFormat("pt-BR", { timeZone: STORE_TZ, day: "numeric", month: "long" });

export function formatDateTime(value: Date | string): string {
  return displayFmt.format(typeof value === "string" ? new Date(value) : value);
}

export function formatDay(value: Date | string): string {
  return dayFmt.format(typeof value === "string" ? new Date(value) : value);
}
