import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { Db, Statement } from "../src/core/db.js";

const MIGRATIONS = join(import.meta.dirname, "..", "migrations");

/**
 * An in-memory SQLite database that looks like D1 to our code. It runs the
 * real migration files, so every test exercises production SQL.
 */
export function createTestDb(): Db {
  const sqlite = new DatabaseSync(":memory:");
  for (const file of readdirSync(MIGRATIONS).filter((f) => f.endsWith(".sql")).sort()) {
    sqlite.exec(readFileSync(join(MIGRATIONS, file), "utf8"));
  }
  const statement = (sql: string, params: unknown[]): Statement => ({
    bind: (...values) => statement(sql, values),
    first: async <T>() => ((sqlite.prepare(sql).get(...(params as never[])) as T | undefined) ?? null),
    all: async <T>() => ({ results: sqlite.prepare(sql).all(...(params as never[])) as T[] }),
    run: async () => sqlite.prepare(sql).run(...(params as never[])),
  });
  return { prepare: (sql) => statement(sql, []) };
}
