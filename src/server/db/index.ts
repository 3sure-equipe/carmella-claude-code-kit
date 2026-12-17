import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { migrate } from "./migrations";

/**
 * Banco SQLite persistente (arquivo local), via módulo nativo `node:sqlite`.
 * Caminho configurável por DATABASE_PATH. Uma conexão por processo.
 */
const globalForDb = globalThis as unknown as { __carmellaDb?: DatabaseSync };

const globalSeed = globalThis as unknown as { __carmellaSeeded?: boolean };

export function dataDir(): string {
  const dir = path.resolve(/*turbopackIgnore: true*/ process.env.DATA_DIR ?? path.join(process.cwd(), "data"));
  seedDataDir(dir);
  return dir;
}

/**
 * Hospedagens sem disco persistente (ex.: Vercel): se SEED_DATA_DIR estiver definido e
 * DATA_DIR ainda não tiver banco, copia o retrato publicado (banco + fotos) para DATA_DIR.
 * Alterações feitas no painel nesse modo são temporárias.
 */
function seedDataDir(dir: string) {
  if (globalSeed.__carmellaSeeded || !process.env.SEED_DATA_DIR) return;
  globalSeed.__carmellaSeeded = true;
  if (fs.existsSync(path.join(dir, "carmella.db"))) return;
  const seed = path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.SEED_DATA_DIR);
  if (fs.existsSync(seed)) fs.cpSync(seed, dir, { recursive: true });
}

export function getDb(): DatabaseSync {
  if (globalForDb.__carmellaDb) return globalForDb.__carmellaDb;
  const file = path.resolve(/*turbopackIgnore: true*/ process.env.DATABASE_PATH ?? path.join(dataDir(), "carmella.db"));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
  migrate(db);
  globalForDb.__carmellaDb = db;
  return db;
}

/** Executa fn numa transação (BEGIN IMMEDIATE). */
export function tx<T>(fn: (db: DatabaseSync) => T): T {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const out = fn(db);
    db.exec("COMMIT");
    return out;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
