import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import Database from "better-sqlite3";
import pg from "pg";
import { dataDir, sqlitePath } from "@/lib/storage";

const databaseUrl = process.env.DATABASE_URL?.trim() ?? "";
const published = (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
const cache = globalThis as unknown as {
  dbPool?: pg.Pool;
  dbLocal?: Promise<PGlite>;
  dbSqlite?: Database.Database;
  dbReady?: Promise<void>;
};

function building(): boolean {
  return (
    process.env.npm_lifecycle_event === "build" ||
    process.env.NEXT_PHASE === "phase-production-build"
  );
}

function sqliteEnabled(): boolean {
  return databaseUrl === "" && dataDir() !== "" && !building();
}

export async function sql<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  await ready();
  if (databaseUrl !== "") {
    cache.dbPool ??= new pg.Pool({ connectionString: databaseUrl, max: 5 });
    return (await cache.dbPool.query(text, params)).rows as T[];
  }
  if (sqliteEnabled()) {
    const db = sqlite();
    const converted = toSqlite(text);
    const values = params.map(sqliteValue);
    const statement = db.prepare(converted);
    if (statement.reader) {
      return statement.all(...values) as T[];
    }
    statement.run(...values);
    return [];
  }
  cache.dbLocal ??= startLocal().catch((error: unknown) => {
    cache.dbLocal = undefined;
    throw error;
  });
  return (await (await cache.dbLocal).query<T>(text, params)).rows;
}

async function ready(): Promise<void> {
  cache.dbReady ??= (async () => {
    if (databaseUrl !== "") return;
    if (published && !building()) {
      throw new Error(
        "DATABASE_URL is not set: declare the database in cursor-app.json and publish again",
      );
    }
    if (sqliteEnabled()) {
      sqlite();
      return;
    }
    await startLocal();
  })().catch((error: unknown) => {
    cache.dbReady = undefined;
    throw error;
  });
  await cache.dbReady;
}

function sqlite(): Database.Database {
  if (cache.dbSqlite) return cache.dbSqlite;
  const dir = dataDir();
  const db = new Database(sqlitePath());
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(
    "create table if not exists schema_migrations (name text primary key)",
  );
  const done = new Set(
    db.prepare("select name from schema_migrations").all().map((row) => {
      return (row as { name: string }).name;
    }),
  );
  const migrationDir = path.join(process.cwd(), "migrations", "sqlite");
  const files = readdirSync(migrationDir)
    .filter((file) => file.endsWith(".sql"))
    .sort();
  for (const file of files.filter((name) => !done.has(name))) {
    db.exec(readFileSync(path.join(migrationDir, file), "utf8"));
    db.prepare("insert into schema_migrations (name) values (?)").run(file);
  }
  mkdirSync(path.join(dir, "files"), { recursive: true });
  cache.dbSqlite = db;
  return db;
}

function toSqlite(text: string): string {
  return text
    .replace(/\$(\d+)/g, "?")
    .replace(/::jsonb/g, "")
    .replace(/::text/g, "")
    .replace(/\bnow\(\)/g, "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')");
}

function sqliteValue(value: unknown): unknown {
  if (typeof value === "boolean") return value ? 1 : 0;
  if (Buffer.isBuffer(value)) return value;
  return value;
}

async function startLocal(): Promise<PGlite> {
  const db = new PGlite(
    process.env.NODE_ENV === "production" ? undefined : ".pglite",
  );
  try {
    await db.exec(
      "create table if not exists schema_migrations (name text primary key)",
    );
    const done = new Set(
      (await db.query<{ name: string }>("select name from schema_migrations")).rows.map(
        (row) => row.name,
      ),
    );
    const dir = path.join(process.cwd(), "migrations");
    const files = (await readdir(dir).catch(() => []))
      .filter((file) => file.endsWith(".sql"))
      .sort();
    for (const file of files.filter((name) => !done.has(name))) {
      const migration = await readFile(path.join(dir, file), "utf8");
      await db.transaction(async (tx) => {
        await tx.exec(migration);
        await tx.query("insert into schema_migrations (name) values ($1)", [file]);
      });
    }
    return db;
  } catch (error) {
    await db.close().catch(() => undefined);
    throw error;
  }
}

export function asBuffer(value: unknown): Buffer {
  if (Buffer.isBuffer(value)) return value;
  if (value instanceof Uint8Array) return Buffer.from(value);
  if (typeof value === "string") {
    if (value.startsWith("\\x")) return Buffer.from(value.slice(2), "hex");
    return Buffer.from(value, "base64");
  }
  throw new Error("Unsupported binary column value");
}
