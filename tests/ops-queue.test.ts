import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import Database from "better-sqlite3";
import { initSchema } from "@/db/init";
import { getDb } from "@/db/db";
import { runAssignment } from "@/lib/assignment";
import { createRequest, listAgentsWithLoad, listRequests } from "@/lib/queries";
import { validateCreateRequest } from "@/lib/validation";

function withTempDbPath(fn: (dbPath: string) => void) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ops-queue-test-"));
  const dbPath = path.join(dir, "test.db");
  const prev = process.env.DB_PATH;
  process.env.DB_PATH = dbPath;

  try {
    fn(dbPath);
  } finally {
    const globalForDb = globalThis as typeof globalThis & {
      __opsQueueDb?: Database.Database;
      __opsQueueDbPath?: string;
    };
    if (globalForDb.__opsQueueDb) {
      globalForDb.__opsQueueDb.close();
      globalForDb.__opsQueueDb = undefined;
      globalForDb.__opsQueueDbPath = undefined;
    }

    if (prev === undefined) {
      delete process.env.DB_PATH;
    } else {
      process.env.DB_PATH = prev;
    }

    fs.rmSync(dir, { recursive: true, force: true });
  }
}

describe("validateCreateRequest", () => {
  it("accepts valid input and trims title / normalizes skill case", () => {
    const result = validateCreateRequest({
      title: "  Fix webhook timeout  ",
      priority: "1",
      skill: " API ",
      effortPoints: 3,
    });

    assert.equal(result.ok, true);
    if (result.ok) {
      assert.deepEqual(result.data, {
        title: "Fix webhook timeout",
        priority: 1,
        skill: "api",
        effortPoints: 3,
      });
    }
  });

  it("rejects out-of-range and malformed fields with clear errors", () => {
    const result = validateCreateRequest({
      title: "hi",
      priority: 4,
      skill: "mobile",
      effortPoints: 2.5,
    });

    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.ok(result.errors.title);
      assert.ok(result.errors.priority);
      assert.ok(result.errors.skill);
      assert.ok(result.errors.effortPoints);
    }
  });

  it("rejects titles longer than 120 chars and non-object bodies", () => {
    const tooLong = validateCreateRequest({
      title: "a".repeat(121),
      priority: 2,
      skill: "ui",
      effortPoints: 1,
    });
    assert.equal(tooLong.ok, false);
    if (!tooLong.ok) {
      assert.ok(tooLong.errors.title);
    }

    const nonObject = validateCreateRequest(null);
    assert.equal(nonObject.ok, false);
    if (!nonObject.ok) {
      assert.ok(nonObject.errors.title);
    }
  });
});

describe("seeding, assignment, filters, and persistence", () => {
  it("seeds 3 agents and 9 requests in priority/age/id order", () => {
    withTempDbPath(() => {
      const db = getDb();
      const agents = listAgentsWithLoad(db);
      const requests = listRequests(db);

      assert.deepEqual(
        agents.map((a) => a.id),
        ["A1", "A2", "A3"]
      );
      assert.deepEqual(
        requests.map((r) => r.id),
        ["R101", "R103", "R105", "R102", "R106", "R107", "R108", "R104", "R109"]
      );
      assert.ok(requests.every((r) => r.assignedAgentId === null));
      assert.ok(requests.every((r) => r.unassignedReason === null));
    });
  });

  it("assigns the seed queue deterministically and is idempotent on rerun", () => {
    withTempDbPath(() => {
      const db = getDb();

      const first = runAssignment(db);
      assert.deepEqual(first, {
        newlyAssignedCount: 6,
        unassignedIds: ["R105", "R106", "R108"],
      });

      const snapshotAfterFirst = listRequests(db);
      const byId = Object.fromEntries(snapshotAfterFirst.map((r) => [r.id, r]));

      assert.equal(byId.R101.assignedAgentId, "A2");
      assert.equal(byId.R103.assignedAgentId, "A3");
      assert.equal(byId.R105.unassignedReason, "no_matching_skill");
      assert.equal(byId.R102.assignedAgentId, "A1");
      assert.equal(byId.R106.unassignedReason, "no_capacity");
      assert.equal(byId.R107.assignedAgentId, "A1");
      assert.equal(byId.R108.unassignedReason, "no_capacity");
      assert.equal(byId.R104.assignedAgentId, "A2");
      // R109 ties A2 (1->0 left) and A3 (1->0 left); A2 wins on lower ID
      assert.equal(byId.R109.assignedAgentId, "A2");

      const agents = Object.fromEntries(
        listAgentsWithLoad(db).map((a) => [a.id, a])
      );
      assert.equal(agents.A1.remainingPoints, 0);
      assert.equal(agents.A2.remainingPoints, 0);
      assert.equal(agents.A3.remainingPoints, 1);

      const second = runAssignment(db);
      assert.deepEqual(second, {
        newlyAssignedCount: 0,
        unassignedIds: ["R105", "R106", "R108"],
      });
      assert.deepEqual(listRequests(db), snapshotAfterFirst);
    });
  });

  it("supports priority and assignment status filters", () => {
    withTempDbPath(() => {
      const db = getDb();
      runAssignment(db);

      assert.deepEqual(
        listRequests(db, { priority: 1, status: "unassigned" }).map(
          (r) => r.id
        ),
        ["R105"]
      );
      assert.deepEqual(
        listRequests(db, { status: "no_capacity" }).map((r) => r.id),
        ["R106", "R108"]
      );
      assert.deepEqual(
        listRequests(db, { status: "no_matching_skill" }).map((r) => r.id),
        ["R105"]
      );
      assert.deepEqual(
        listRequests(db, { status: "pending" }).map((r) => r.id),
        []
      );
      assert.equal(listRequests(db, { status: "assigned" }).length, 6);
    });
  });

  it("persists created requests and assignments after reopening the DB", () => {
    withTempDbPath((dbPath) => {
      const db = getDb();
      runAssignment(db);

      const created = createRequest(db, {
        title: "Update mobile header padding",
        priority: 1,
        skill: "ui",
        effortPoints: 1,
      });

      assert.equal(created.id, "R110");
      assert.ok(!Number.isNaN(Date.parse(created.createdAt)));

      // Simulate restart by closing and opening a fresh connection to the same file
      db.close();
      const globalForDb = globalThis as typeof globalThis & {
        __opsQueueDb?: Database.Database;
        __opsQueueDbPath?: string;
      };
      globalForDb.__opsQueueDb = undefined;
      globalForDb.__opsQueueDbPath = undefined;

      const reopened = getDb();
      assert.equal(fs.existsSync(dbPath), true);

      const requests = listRequests(reopened);
      assert.equal(requests.length, 10);
      assert.equal(
        requests.find((r) => r.id === "R110")?.title,
        "Update mobile header padding"
      );

      // Next run assigns only R110 to A3 (ui skill, 1 point left)
      const third = runAssignment(reopened);
      assert.deepEqual(third, {
        newlyAssignedCount: 1,
        unassignedIds: ["R105", "R106", "R108"],
      });
      assert.equal(
        listRequests(reopened).find((r) => r.id === "R110")?.assignedAgentId,
        "A3"
      );
    });
  });

  it("breaks request and agent ties by lowest ID", () => {
    const db = new Database(":memory:");
    try {
      initSchema(db);
      db.prepare(
        "INSERT INTO agents (id, name, skills, capacity_points) VALUES (?, ?, ?, ?)"
      ).run("A2", "Two", JSON.stringify(["api"]), 3);
      db.prepare(
        "INSERT INTO agents (id, name, skills, capacity_points) VALUES (?, ?, ?, ?)"
      ).run("A1", "One", JSON.stringify(["api"]), 3);

      const insertReq = db.prepare(
        `INSERT INTO requests (id, title, priority, skill, effort_points, created_at, assigned_agent_id, unassigned_reason)
         VALUES (?, ?, ?, ?, ?, ?, NULL, NULL)`
      );
      insertReq.run("R202", "Second", 1, "api", 2, "2026-11-10T09:00:00Z");
      insertReq.run("R201", "First", 1, "api", 2, "2026-11-10T09:00:00Z");

      const result = runAssignment(db);
      assert.deepEqual(result, { newlyAssignedCount: 2, unassignedIds: [] });

      const byId = Object.fromEntries(
        listRequests(db).map((r) => [r.id, r.assignedAgentId])
      );
      // R201 processed before R202 (same priority + timestamp, lower ID)
      // R201 ties A1/A2 (1 left each) -> A1; R202 goes to A2
      assert.equal(byId.R201, "A1");
      assert.equal(byId.R202, "A2");
    } finally {
      db.close();
    }
  });
});
