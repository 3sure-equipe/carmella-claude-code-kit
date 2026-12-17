import { randomBytes } from "node:crypto";
import sharp, { type Metadata, type Sharp } from "sharp";
import { getDb, tx } from "./db";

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

export const FILE_RE = /^([a-z0-9]{16})-(\d{2,4})\.webp$/;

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

export async function getMedia(ids: (number | null | undefined)[]): Promise<Map<number, Media>> {
  const clean = [...new Set(ids.filter((x): x is number => typeof x === "number" && Number.isInteger(x)))];
  const map = new Map<number, Media>();
  if (!clean.length) return map;
  const rows = await (await getDb()).all(
    `SELECT id, key, width, height, widths, alt, source, license FROM media WHERE id IN (${clean.map(() => "?").join(",")})`,
    ...clean,
  );
  for (const r of rows) map.set(r.id as number, rowToMedia(r));
  return map;
}

export async function getOneMedia(id: number | null | undefined): Promise<Media | null> {
  if (id == null) return null;
  return (await getMedia([id])).get(id) ?? null;
}

/** Bytes de uma versão WebP (rota /media/[file]). */
export async function getMediaFile(key: string, width: number): Promise<Uint8Array | null> {
  const row = await (await getDb()).get<{ data: Uint8Array }>("SELECT data FROM media_files WHERE key = ? AND width = ?", key, width);
  return row ? row.data : null;
}

export class UploadError extends Error {}

/** Grava a foto e suas versões já geradas (usado também pela importação de dados). */
export async function insertMedia(
  m: { key: string; width: number; height: number; widths: number[]; alt: string; source: string; license: string },
  files: { width: number; data: Uint8Array }[],
): Promise<Media> {
  const id = await tx(async (db) => {
    const r = await db.get<{ id: number }>(
      "INSERT INTO media (key, width, height, widths, alt, source, license) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id",
      m.key,
      m.width,
      m.height,
      JSON.stringify(m.widths),
      m.alt,
      m.source,
      m.license,
    );
    for (const f of files) await db.run("INSERT INTO media_files (key, width, data) VALUES (?, ?, ?)", m.key, f.width, f.data);
    return r!.id;
  });
  return (await getOneMedia(id))!;
}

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
  const files: { width: number; data: Uint8Array }[] = [];
  for (const w of unique) {
    const data = await sharp(input).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
    files.push({ width: w, data });
  }
  return insertMedia(
    { key, width, height, widths: unique, alt: meta.alt.trim(), source: meta.source?.trim() ?? "", license: meta.license?.trim() ?? "" },
    files,
  );
}

export async function updateMediaMeta(id: number, meta: { alt: string; source: string; license: string }) {
  await (await getDb()).run("UPDATE media SET alt = ?, source = ?, license = ? WHERE id = ?", meta.alt, meta.source, meta.license, id);
}

export async function listAllMedia(): Promise<(Media & { usage: string[] })[]> {
  const db = await getDb();
  const rows = await db.all("SELECT id, key, width, height, widths, alt, source, license FROM media ORDER BY id DESC");
  const prods = await db.all<{ media_id: number; name: string }>(
    "SELECT pi.media_id, p.name FROM product_images pi JOIN products p ON p.id = pi.product_id",
  );
  const looks = await db.all<{ media_id: number; title: string }>("SELECT media_id, title FROM looks WHERE media_id IS NOT NULL");
  return rows.map((r) => {
    const m = rowToMedia(r);
    const usage = [
      ...prods.filter((p) => p.media_id === m.id).map((p) => `Peça: ${p.name}`),
      ...looks.filter((l) => l.media_id === m.id).map((l) => `Look: ${l.title}`),
    ];
    return { ...m, usage };
  });
}
