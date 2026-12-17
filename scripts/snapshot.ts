/**
 * Gera deploy-data/ (banco + fotos) para publicar em hospedagem sem disco persistente.
 * Sessões e tentativas de login não são copiadas.
 *
 *   npm run snapshot
 */
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { dataDir, getDb } from "../src/server/db";

const out = path.resolve("deploy-data");
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const file = path.join(out, "carmella.db");
getDb().exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`);
const snap = new DatabaseSync(file);
snap.exec("DELETE FROM sessions; DELETE FROM login_attempts; PRAGMA journal_mode = DELETE;");
const used = new Set((snap.prepare("SELECT key FROM media").all() as { key: string }[]).map((r) => r.key));
snap.close();

const src = path.join(dataDir(), "uploads");
fs.mkdirSync(path.join(out, "uploads"));
let n = 0;
for (const f of fs.readdirSync(src)) {
  if ([...used].some((k) => f.startsWith(k + "-"))) {
    fs.copyFileSync(path.join(src, f), path.join(out, "uploads", f));
    n++;
  }
}
console.log(`deploy-data/ pronto: banco + ${n} arquivos de foto.`);
