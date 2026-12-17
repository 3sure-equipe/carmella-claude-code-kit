/**
 * Copia os dados da versão antiga (SQLite + pasta de fotos) para o Postgres atual.
 *
 *   npm run import:sqlite -- --from data/carmella.db --uploads data/uploads
 *
 * O destino é o banco de DATABASE_URL (ou o PGlite local, sem ela). Mantém os ids
 * (as configurações da loja guardam ids de fotos). Não copia sessões nem tentativas de login.
 * Recusa rodar se o destino já tiver peças, para não duplicar nada.
 */
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { closeDb, tx } from "../src/server/db";

function arg(name: string, fallback: string) {
  const i = process.argv.indexOf(`--${name}`);
  return path.resolve(i >= 0 ? process.argv[i + 1] : fallback);
}

const TABLES: { name: string; cols: string[]; serial?: boolean }[] = [
  { name: "users", cols: ["id", "email", "name", "password_hash", "role", "created_at"], serial: true },
  { name: "settings", cols: ["key", "value", "updated_at"] },
  { name: "categories", cols: ["id", "name", "slug", "sort"], serial: true },
  { name: "media", cols: ["id", "key", "width", "height", "widths", "alt", "source", "license", "created_at"], serial: true },
  {
    name: "products",
    cols: ["id", "slug", "name", "description", "category_id", "price_cents", "show_price", "colors", "sizes", "occasions", "styles",
      "is_new", "is_featured", "is_demo", "status", "sort", "created_at", "updated_at"],
    serial: true,
  },
  { name: "product_images", cols: ["product_id", "media_id", "sort"] },
  { name: "looks", cols: ["id", "slug", "title", "description", "media_id", "status", "is_demo", "sort", "created_at", "updated_at"], serial: true },
  { name: "look_items", cols: ["look_id", "product_id", "sort"] },
  {
    name: "promotions",
    cols: ["id", "title", "reason", "reason_other", "show_reason", "discount_type", "percent", "conditions", "starts_at", "ends_at",
      "status", "created_by", "created_at", "updated_at"],
    serial: true,
  },
  { name: "promotion_items", cols: ["promotion_id", "product_id", "original_cents", "promo_cents", "percent"] },
];

async function main() {
  const from = arg("from", "data/carmella.db");
  const uploads = arg("uploads", "data/uploads");
  if (!fs.existsSync(from)) throw new Error(`Banco de origem não encontrado: ${from}`);
  const src = new DatabaseSync(from, { readOnly: true });

  const report: string[] = [];
  await tx(async (db) => {
    if (await db.get("SELECT 1 FROM products LIMIT 1")) {
      throw new Error("O banco de destino já tem peças. Nada foi copiado.");
    }
    for (const t of TABLES) {
      const rows = src.prepare(`SELECT ${t.cols.join(", ")} FROM ${t.name}${t.name === "promotion_items" ? " ORDER BY rowid" : ""}`).all() as Record<
        string,
        unknown
      >[];
      const extra = t.name === "promotion_items" ? ", sort" : "";
      const marks = t.cols.map(() => "?").join(", ") + (extra ? ", ?" : "");
      for (const [i, r] of rows.entries()) {
        const vals = t.cols.map((c) => r[c] ?? null);
        if (extra) vals.push(i);
        await db.run(`INSERT INTO ${t.name} (${t.cols.join(", ")}${extra}) VALUES (${marks})`, ...vals);
      }
      if (t.serial) {
        await db.get(`SELECT setval(pg_get_serial_sequence('carmella.${t.name}', 'id'), coalesce((SELECT max(id) FROM ${t.name}), 0) + 1, false)`);
      }
      report.push(`${t.name}: ${rows.length}`);

      if (t.name === "media") {
        let files = 0;
        for (const m of rows) {
          for (const w of JSON.parse(String(m.widths)) as number[]) {
            const file = path.join(uploads, `${m.key}-${w}.webp`);
            if (!fs.existsSync(file)) throw new Error(`Arquivo de foto ausente: ${file}`);
            await db.run("INSERT INTO media_files (key, width, data) VALUES (?, ?, ?)", m.key, w, fs.readFileSync(file));
            files++;
          }
        }
        report.push(`media_files: ${files}`);
      }
    }
  });
  src.close();
  console.log("Copiado:\n  " + report.join("\n  "));
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(closeDb);
