import { randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import sharp, { type Metadata, type Sharp } from "sharp";
import { dataDir, getDb } from "./db";

export type Media = {
  id: number;
  key: string;
  width: number;
  height: number;
  widths: number[];
  alt: string;
  source: string;
  license: string;
};

const TARGET_WIDTHS = [480, 960, 1600, 2400];
const MAX_BYTES = 12 * 1024 * 1024;
const ACCEPTED = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

export function uploadsDir() {
  return path.join(dataDir(), "uploads");
}

export const FILE_RE = /^[a-z0-9]{16}-\d{2,4}\.webp$/;

function rowToMedia(r: Record<string, unknown>): Media {
  return {
    id: r.id as number,
    key: r.key as string,
    width: r.width as number,
    height: r.height as number,
    widths: JSON.parse(r.widths as string) as number[],
    alt: r.alt as string,
    source: r.source as string,
    license: r.license as string,
  };
}

export function getMedia(ids: (number | null | undefined)[]): Map<number, Media> {
  const clean = [...new Set(ids.filter((x): x is number => typeof x === "number"))];
  const map = new Map<number, Media>();
  if (!clean.length) return map;
  const rows = getDb()
    .prepare(`SELECT * FROM media WHERE id IN (${clean.map(() => "?").join(",")})`)
    .all(...clean) as Record<string, unknown>[];
  for (const r of rows) map.set(r.id as number, rowToMedia(r));
  return map;
}

export function getOneMedia(id: number | null | undefined): Media | null {
  if (id == null) return null;
  return getMedia([id]).get(id) ?? null;
}

export class UploadError extends Error {}

/** Valida, corrige orientação e gera versões WebP responsivas (sem alterar cor/proporção). */
export async function saveUpload(file: File, meta: { alt: string; source?: string; license?: string }): Promise<Media> {
  if (!ACCEPTED.has(file.type)) throw new UploadError("Envie fotos em JPG, PNG, WebP ou AVIF.");
  if (file.size > MAX_BYTES) throw new UploadError("A foto passa de 12 MB. Exporte em tamanho menor e tente de novo.");
  if (file.size === 0) throw new UploadError("Arquivo vazio.");
  const input = Buffer.from(await file.arrayBuffer());
  let base: Sharp;
  let info: Metadata;
  try {
    base = sharp(input, { failOn: "error" }).rotate();
    info = await base.metadata();
  } catch {
    throw new UploadError("Não foi possível ler esta imagem.");
  }
  const oriented = (info.orientation ?? 1) >= 5;
  const width = (oriented ? info.height : info.width) ?? 0;
  const height = (oriented ? info.width : info.height) ?? 0;
  if (width < 300 || height < 300) throw new UploadError("Foto pequena demais (mínimo 300 px). Envie o arquivo original.");

  const key = randomBytes(8).toString("hex");
  const widths = TARGET_WIDTHS.filter((w) => w < width);
  widths.push(Math.min(width, 2400));
  const unique = [...new Set(widths)].sort((a, b) => a - b);
  fs.mkdirSync(uploadsDir(), { recursive: true });
  for (const w of unique) {
    await sharp(input)
      .rotate()
      .resize({ width: w, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toFile(path.join(uploadsDir(), `${key}-${w}.webp`));
  }
  const res = getDb()
    .prepare("INSERT INTO media (key, width, height, widths, alt, source, license) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .run(key, width, height, JSON.stringify(unique), meta.alt.trim(), meta.source?.trim() ?? "", meta.license?.trim() ?? "");
  return getOneMedia(Number(res.lastInsertRowid))!;
}

export function updateMediaMeta(id: number, meta: { alt: string; source: string; license: string }) {
  getDb().prepare("UPDATE media SET alt = ?, source = ?, license = ? WHERE id = ?").run(meta.alt, meta.source, meta.license, id);
}

export function listAllMedia(): (Media & { usage: string[] })[] {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM media ORDER BY id DESC").all() as Record<string, unknown>[];
  return rows.map((r) => {
    const m = rowToMedia(r);
    const usage: string[] = [];
    const prods = db
      .prepare("SELECT p.name FROM product_images pi JOIN products p ON p.id = pi.product_id WHERE pi.media_id = ?")
      .all(m.id) as { name: string }[];
    for (const p of prods) usage.push(`Peça: ${p.name}`);
    const looks = db.prepare("SELECT title FROM looks WHERE media_id = ?").all(m.id) as { title: string }[];
    for (const l of looks) usage.push(`Look: ${l.title}`);
    return { ...m, usage };
  });
}
