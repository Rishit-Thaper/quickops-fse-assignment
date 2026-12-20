import Database from "better-sqlite3";

export function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS agents (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      skills TEXT NOT NULL,
      capacity_points INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS requests (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      priority INTEGER NOT NULL CHECK (priority IN (1, 2, 3)),
      skill TEXT NOT NULL CHECK (skill IN ('api', 'ui', 'data', 'security')),
      effort_points INTEGER NOT NULL CHECK (effort_points BETWEEN 1 AND 5),
      created_at TEXT NOT NULL,
      assigned_agent_id TEXT REFERENCES agents(id),
      unassigned_reason TEXT CHECK (unassigned_reason IN ('no_matching_skill', 'no_capacity') OR unassigned_reason IS NULL)
    );
  `);
}
