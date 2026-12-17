import { closeDb, getDb } from "../src/server/db";

// getDb() aplica as migrations pendentes
getDb()
  .then(async (db) => {
    const r = await db.get<{ v: number }>("SELECT max(version)::int AS v FROM carmella.schema_migrations");
    console.log(`Banco pronto (versão ${r?.v ?? 0}).`);
  })
  .finally(closeDb);
