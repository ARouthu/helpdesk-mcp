/**
 * The subset of Cloudflare D1's API this project uses. In production the real
 * D1Database satisfies it; in tests a thin wrapper over Node's built-in SQLite
 * does (test/sqlite-d1.ts). D1 is SQLite underneath, so the tests run the
 * exact same SQL as production.
 */
export interface Db {
  prepare(sql: string): Statement;
}

export interface Statement {
  bind(...values: unknown[]): Statement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
}
