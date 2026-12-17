import { AsyncLocalStorage } from "node:async_hooks";
import path from "node:path";
import { migrate } from "./migrations";

/**
 * Banco Postgres.
 * - Com DATABASE_URL (Supabase/produção): conexão via `postgres`.
 * - Sem DATABASE_URL (desenvolvimento local e testes): PGlite, um Postgres embutido que grava em
 *   PGLITE_DIR (padrão ./data/pglite; "memory://" para memória).
 *
 * As tabelas ficam no schema `carmella`, fora do schema `public` que a API do Supabase expõe.
 * O SQL usa `?` como marcador; ele é convertido para $1, $2… antes de enviar.
 */

export type Row = Record<string, unknown>;

export interface Db {
  all<T = Row>(sql: string, ...params: unknown[]): Promise<T[]>;
  get<T = Row>(sql: string, ...params: unknown[]): Promise<T | undefined>;
  /** Executa e devolve o número de linhas afetadas. */
  run(sql: string, ...params: unknown[]): Promise<number>;
  /** Vários comandos separados por ";" (sem parâmetros). */
  exec(sql: string): Promise<void>;
}

type Driver = Db & { tx<T>(fn: (db: Db) => Promise<T>): Promise<T>; close(): Promise<void> };

export const SCHEMA = "carmella";

/** Agora em ISO UTC (mesmo formato de Date.toISOString), para colunas de data em texto. */
export const NOW_ISO = `to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;

function placeholders(sql: string): string {
  let n = 0;
  return sql.replace(/\?/g, () => `$${++n}`);
}

async function postgresDriver(url: string): Promise<Driver> {
  const { default: postgres } = await import("postgres");
  const sql = postgres(url, {
    max: 4,
    idle_timeout: 20,
    prepare: false, // compatível com o pooler do Supabase (modo transação)
    connection: { search_path: SCHEMA },
    onnotice: () => {},
  });
  type Q = { unsafe: (query: string, params?: never[]) => PromiseLike<unknown[] & { count: number }> };
  const wrap = (q: Q): Db => ({
    all: async <T,>(text: string, ...params: unknown[]) =>
      (await q.unsafe(placeholders(text), params as never[])) as unknown as T[],
    get: async <T,>(text: string, ...params: unknown[]) =>
      ((await q.unsafe(placeholders(text), params as never[])) as unknown as T[])[0],
    run: async (text: string, ...params: unknown[]) => (await q.unsafe(placeholders(text), params as never[])).count,
    exec: async (text: string) => {
      await q.unsafe(text);
    },
  });
  return {
    ...wrap(sql as unknown as Q),
    tx: <T,>(fn: (db: Db) => Promise<T>) => sql.begin((t) => fn(wrap(t as unknown as Q))) as Promise<T>,
    close: () => sql.end({ timeout: 5 }),
  };
}

async function pgliteDriver(dir: string): Promise<Driver> {
  const { PGlite } = await import("@electric-sql/pglite");
  const pg = await PGlite.create(dir === "memory://" ? undefined : dir);
  await pg.exec(`CREATE SCHEMA IF NOT EXISTS ${SCHEMA}; SET search_path TO ${SCHEMA};`);
  type Q = Pick<typeof pg, "query" | "exec">;
  const wrap = (q: Q): Db => ({
    all: async <T,>(text: string, ...params: unknown[]) => (await q.query<T>(placeholders(text), params)).rows,
    get: async <T,>(text: string, ...params: unknown[]) => (await q.query<T>(placeholders(text), params)).rows[0],
    run: async (text: string, ...params: unknown[]) => (await q.query(placeholders(text), params)).affectedRows ?? 0,
    exec: async (text: string) => {
      await q.exec(text);
    },
  });
  return { ...wrap(pg), tx: (fn) => pg.transaction((t) => fn(wrap(t))), close: () => pg.close() };
}

const g = globalThis as unknown as { __carmellaDb?: Promise<Driver> };
const txStore = new AsyncLocalStorage<Db>();

async function connect(): Promise<Driver> {
  const url = process.env.DATABASE_URL;
  // Em hospedagem (Vercel) não há disco para o PGlite: sem DATABASE_URL, falha com mensagem clara.
  if (!url && process.env.VERCEL) throw new Error("DATABASE_URL não configurada no projeto da Vercel.");
  const driver = url
    ? await postgresDriver(url)
    : await pgliteDriver(process.env.PGLITE_DIR ?? path.join(/*turbopackIgnore: true*/ process.cwd(), "data", "pglite"));
  await migrate(driver);
  return driver;
}

function driver(): Promise<Driver> {
  if (!g.__carmellaDb) {
    g.__carmellaDb = connect().catch((e) => {
      g.__carmellaDb = undefined;
      throw e;
    });
  }
  return g.__carmellaDb;
}

/** Conexão atual: dentro de tx(), devolve a da transação. */
export async function getDb(): Promise<Db> {
  return txStore.getStore() ?? (await driver());
}

/**
 * Executa fn numa transação. Chamadas a getDb() dentro dela usam a mesma conexão.
 * `lock` serializa operações que verificam e gravam (ex.: conflito de promoções).
 */
export async function tx<T>(fn: (db: Db) => Promise<T>, opts: { lock?: number } = {}): Promise<T> {
  const current = txStore.getStore();
  if (current) return fn(current);
  return (await driver()).tx(async (db) => {
    if (opts.lock != null) await db.get("SELECT pg_advisory_xact_lock(?::bigint)", opts.lock);
    return txStore.run(db, () => fn(db));
  });
}

/** Fecha a conexão (scripts de linha de comando). */
export async function closeDb(): Promise<void> {
  const d = g.__carmellaDb;
  g.__carmellaDb = undefined;
  if (d) await (await d).close();
}
