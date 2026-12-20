import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { seedIfNeeded } from "./seed";
import { initSchema } from "./init";

const DEFAULT_DB_PATH = path.join(process.cwd(), "data", "ops-queue.db");
export const SEED_PATH = path.join(process.cwd(), "seed.json");

// Keep a single connection
const globalForDb = globalThis as typeof globalThis & {
  __opsQueueDb?: Database.Database;
  __opsQueueDbPath?: string;
};

export function getDbPath(): string {
  return process.env.DB_PATH || DEFAULT_DB_PATH;
}

export function getDb(): Database.Database {
  const targetPath = getDbPath();

  if (globalForDb.__opsQueueDb && globalForDb.__opsQueueDbPath === targetPath) {
    return globalForDb.__opsQueueDb;
  }

  if (globalForDb.__opsQueueDb) {
    globalForDb.__opsQueueDb.close();
  }

  if (targetPath !== ":memory:") {
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  }

  const db = new Database(targetPath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  initSchema(db);
  seedIfNeeded(db);

  globalForDb.__opsQueueDb = db;
  globalForDb.__opsQueueDbPath = targetPath;

  return db;
}

export function generateNextRequestId(db: Database.Database): string {
  const rows = db.prepare("SELECT id FROM requests").all() as Array<{
    id: string;
  }>;

  let maxNum = 100;
  for (const row of rows) {
    const match = /^R(\d+)$/.exec(row.id);
    if (match) {
      const num = Number(match[1]);
      if (num > maxNum) {
        maxNum = num;
      }
    }
  }

  return `R${maxNum + 1}`;
}
