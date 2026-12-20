import fs from "node:fs";
import Database from "better-sqlite3";
import { SEED_PATH } from "./db";
import { SeedFile } from "@/lib/types";

export function seedIfNeeded(db: Database.Database) {
  const alreadySeeded = db
    .prepare("SELECT value FROM meta WHERE key = 'seeded'")
    .get() as { value: string } | undefined;

  if (alreadySeeded?.value === "1") {
    return;
  }

  const raw = fs.readFileSync(SEED_PATH, "utf8");
  const seed = JSON.parse(raw) as SeedFile;

  const insertAgent = db.prepare(`
    INSERT OR IGNORE INTO agents (id, name, skills, capacity_points)
    VALUES (@id, @name, @skills, @capacityPoints)
  `);

  const insertRequest = db.prepare(`
    INSERT OR IGNORE INTO requests (
      id, title, priority, skill, effort_points, created_at, assigned_agent_id, unassigned_reason
    ) VALUES (
      @id, @title, @priority, @skill, @effortPoints, @createdAt, NULL, NULL
    )
  `);

  const markSeeded = db.prepare(`
    INSERT OR REPLACE INTO meta (key, value) VALUES ('seeded', '1')
  `);

  try {
    db.exec("BEGIN");

    for (const agent of seed.agents) {
      insertAgent.run({
        id: agent.id,
        name: agent.name,
        skills: JSON.stringify(agent.skills),
        capacityPoints: agent.capacityPoints,
      });
    }

    for (const req of seed.requests) {
      insertRequest.run({
        id: req.id,
        title: req.title,
        priority: req.priority,
        skill: req.skill,
        effortPoints: req.effortPoints,
        createdAt: req.createdAt,
      });
    }

    markSeeded.run();
    db.exec("COMMIT");
  } catch (error) {
    if (db.inTransaction) {
      db.exec("ROLLBACK");
    }
    throw error;
  }
}
