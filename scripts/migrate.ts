import { getDb } from "../src/server/db";

const db = getDb(); // getDb() aplica as migrations pendentes
const v = (db.prepare("PRAGMA user_version").get() as { user_version: number }).user_version;
console.log(`Banco pronto (versão ${v}).`);
