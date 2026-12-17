import type { Db } from "./index";

const NOW = `to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;

/**
 * Migrations versionadas (Postgres, schema `carmella`). Nunca edite uma migration já aplicada:
 * acrescente uma nova ao final do array. A versão aplicada fica em schema_migrations.
 * Datas ficam em texto ISO UTC (ordenáveis e comparáveis como texto).
 */
export const MIGRATIONS: string[] = [
  // 1 — estrutura inicial
  `
  CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email TEXT NOT NULL,
    name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('owner','admin')),
    created_at TEXT NOT NULL DEFAULT ${NOW}
  );
  CREATE UNIQUE INDEX users_email ON users (lower(email));
  CREATE TABLE sessions (
    id TEXT PRIMARY KEY,               -- sha256 do token (o token em si só existe no cookie)
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT ${NOW}
  );
  CREATE INDEX sessions_user ON sessions(user_id);
  CREATE TABLE login_attempts (
    key TEXT PRIMARY KEY,
    count INTEGER NOT NULL,
    window_start BIGINT NOT NULL
  );

  CREATE TABLE settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,               -- JSON
    updated_at TEXT NOT NULL DEFAULT ${NOW}
  );

  CREATE TABLE media (
    id SERIAL PRIMARY KEY,
    key TEXT NOT NULL UNIQUE,          -- prefixo das versões em media_files
    width INTEGER NOT NULL,
    height INTEGER NOT NULL,
    widths TEXT NOT NULL,              -- JSON: larguras geradas
    alt TEXT NOT NULL DEFAULT '',
    source TEXT NOT NULL DEFAULT '',   -- origem/autoria
    license TEXT NOT NULL DEFAULT '',  -- autorização de uso
    created_at TEXT NOT NULL DEFAULT ${NOW}
  );
  CREATE TABLE media_files (
    key TEXT NOT NULL REFERENCES media(key) ON DELETE CASCADE,
    width INTEGER NOT NULL,
    data BYTEA NOT NULL,               -- WebP
    PRIMARY KEY (key, width)
  );

  CREATE TABLE categories (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    sort INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE products (
    id SERIAL PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    price_cents INTEGER,               -- null = preço sob consulta
    show_price INTEGER NOT NULL DEFAULT 1,
    colors TEXT NOT NULL DEFAULT '[]',
    sizes TEXT NOT NULL DEFAULT '[]',
    occasions TEXT NOT NULL DEFAULT '[]',
    styles TEXT NOT NULL DEFAULT '[]',
    is_new INTEGER NOT NULL DEFAULT 0,
    is_featured INTEGER NOT NULL DEFAULT 0,
    is_demo INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
    sort INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT ${NOW},
    updated_at TEXT NOT NULL DEFAULT ${NOW}
  );
  CREATE INDEX products_status ON products(status, sort);

  CREATE TABLE product_images (
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    media_id INTEGER NOT NULL REFERENCES media(id) ON DELETE CASCADE,
    sort INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (product_id, media_id)
  );

  CREATE TABLE looks (
    id SERIAL PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    media_id INTEGER REFERENCES media(id) ON DELETE SET NULL,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
    is_demo INTEGER NOT NULL DEFAULT 0,
    sort INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT ${NOW},
    updated_at TEXT NOT NULL DEFAULT ${NOW}
  );
  CREATE TABLE look_items (
    look_id INTEGER NOT NULL REFERENCES looks(id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    sort INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (look_id, product_id)
  );

  CREATE TABLE promotions (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    reason TEXT NOT NULL,
    reason_other TEXT NOT NULL DEFAULT '',
    show_reason INTEGER NOT NULL DEFAULT 0,
    discount_type TEXT NOT NULL CHECK (discount_type IN ('percent','fixed')),
    percent DOUBLE PRECISION,           -- usado quando discount_type = 'percent'
    conditions TEXT NOT NULL DEFAULT '',
    starts_at TEXT NOT NULL,            -- ISO UTC
    ends_at TEXT NOT NULL,              -- ISO UTC
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','paused','ended')),
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL DEFAULT ${NOW},
    updated_at TEXT NOT NULL DEFAULT ${NOW},
    CHECK (ends_at > starts_at)
  );
  CREATE TABLE promotion_items (
    promotion_id INTEGER NOT NULL REFERENCES promotions(id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    original_cents INTEGER NOT NULL CHECK (original_cents > 0),
    promo_cents INTEGER NOT NULL CHECK (promo_cents > 0 AND promo_cents < original_cents),
    percent DOUBLE PRECISION NOT NULL CHECK (percent > 0 AND percent <= 100),
    sort INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (promotion_id, product_id)
  );
  CREATE INDEX promotion_items_product ON promotion_items(product_id);

  -- Defesa extra: mesmo fora do schema exposto, nenhuma tabela é acessível pela API pública.
  DO $$ DECLARE t text; BEGIN
    FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = current_schema() LOOP
      EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    END LOOP;
  END $$;
  `,
];

export async function migrate(db: Db & { tx<T>(fn: (db: Db) => Promise<T>): Promise<T> }): Promise<number> {
  await db.exec("CREATE SCHEMA IF NOT EXISTS carmella");
  await db.exec("CREATE TABLE IF NOT EXISTS carmella.schema_migrations (version INTEGER PRIMARY KEY)");
  const current = async (q: Db) =>
    (await q.get<{ v: number }>("SELECT coalesce(max(version), 0)::int AS v FROM carmella.schema_migrations"))!.v;
  if ((await current(db)) >= MIGRATIONS.length) return MIGRATIONS.length;
  return db.tx(async (t) => {
    // vários servidores podem iniciar juntos: só um aplica
    await t.get("SELECT pg_advisory_xact_lock(7031001)");
    let version = await current(t);
    while (version < MIGRATIONS.length) {
      await t.exec(`SET LOCAL search_path TO carmella; ${MIGRATIONS[version]}`);
      version += 1;
      await t.run("INSERT INTO carmella.schema_migrations (version) VALUES (?)", version);
    }
    return version;
  });
}
