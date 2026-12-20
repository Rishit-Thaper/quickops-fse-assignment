import type Database from "better-sqlite3";
import { generateNextRequestId } from "@/db/db";
import type {
  AgentRow,
  AgentWithLoad,
  CreateRequestInput,
  Priority,
  QueueRequest,
  RequestFilters,
  RequestRow,
  Skill,
  UnassignedReason,
} from "@/lib/types";

export function compareIds(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
}

export function compareQueueOrder(
  a: Pick<QueueRequest, "priority" | "createdAt" | "id">,
  b: Pick<QueueRequest, "priority" | "createdAt" | "id">
): number {
  if (a.priority !== b.priority) {
    return a.priority - b.priority;
  }

  const timeA = Date.parse(a.createdAt);
  const timeB = Date.parse(b.createdAt);
  if (!Number.isNaN(timeA) && !Number.isNaN(timeB) && timeA !== timeB) {
    return timeA - timeB;
  }

  if (a.createdAt !== b.createdAt) {
    return a.createdAt.localeCompare(b.createdAt);
  }

  return compareIds(a.id, b.id);
}

function mapRequestRow(row: RequestRow): QueueRequest {
  return {
    id: row.id,
    title: row.title,
    priority: row.priority as Priority,
    skill: row.skill as Skill,
    effortPoints: row.effort_points,
    createdAt: row.created_at,
    assignedAgentId: row.assigned_agent_id,
    assignedAgentName: row.assigned_agent_name,
    unassignedReason: row.unassigned_reason as UnassignedReason | null,
  };
}

export function listAgentsWithLoad(db: Database.Database): AgentWithLoad[] {
  const rows = db
    .prepare(
      `
      SELECT
        a.id,
        a.name,
        a.skills,
        a.capacity_points,
        COALESCE(SUM(r.effort_points), 0) AS assigned_points,
        COUNT(r.id) AS assigned_count
      FROM agents a
      LEFT JOIN requests r ON r.assigned_agent_id = a.id
      GROUP BY a.id
      `
    )
    .all() as AgentRow[];

  return rows
    .map((row) => ({
      id: row.id,
      name: row.name,
      skills: JSON.parse(row.skills) as Skill[],
      capacityPoints: row.capacity_points,
      assignedPoints: row.assigned_points,
      remainingPoints: Math.max(0, row.capacity_points - row.assigned_points),
      assignedCount: row.assigned_count,
    }))
    .sort((a, b) => compareIds(a.id, b.id));
}

export function listRequests(
  db: Database.Database,
  filters: RequestFilters = {}
): QueueRequest[] {
  const clauses: string[] = [];
  const params: Record<string, string | number> = {};

  if (filters.priority && filters.priority !== "all") {
    clauses.push("r.priority = @priority");
    params.priority = filters.priority;
  }

  switch (filters.status) {
    case "assigned":
      clauses.push("r.assigned_agent_id IS NOT NULL");
      break;
    case "unassigned":
      clauses.push("r.assigned_agent_id IS NULL");
      break;
    case "pending":
      clauses.push(
        "r.assigned_agent_id IS NULL AND r.unassigned_reason IS NULL"
      );
      break;
    case "no_matching_skill":
    case "no_capacity":
      clauses.push(
        "r.assigned_agent_id IS NULL AND r.unassigned_reason = @reason"
      );
      params.reason = filters.status;
      break;
    case "all":
    case undefined:
      break;
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";

  const rows = db
    .prepare(
      `
      SELECT
        r.id,
        r.title,
        r.priority,
        r.skill,
        r.effort_points,
        r.created_at,
        r.assigned_agent_id,
        a.name AS assigned_agent_name,
        r.unassigned_reason
      FROM requests r
      LEFT JOIN agents a ON a.id = r.assigned_agent_id
      ${whereSql}
      `
    )
    .all(params) as RequestRow[];

  return rows.map(mapRequestRow).sort(compareQueueOrder);
}

export function createRequest(
  db: Database.Database,
  input: CreateRequestInput
): QueueRequest {
  const insert = db.transaction(() => {
    const id = generateNextRequestId(db);
    const createdAt = new Date().toISOString();

    db.prepare(
      `
      INSERT INTO requests (
        id, title, priority, skill, effort_points, created_at, assigned_agent_id, unassigned_reason
      ) VALUES (
        @id, @title, @priority, @skill, @effortPoints, @createdAt, NULL, NULL
      )
      `
    ).run({
      id,
      title: input.title,
      priority: input.priority,
      skill: input.skill,
      effortPoints: input.effortPoints,
      createdAt,
    });

    return {
      id,
      title: input.title,
      priority: input.priority,
      skill: input.skill,
      effortPoints: input.effortPoints,
      createdAt,
      assignedAgentId: null,
      assignedAgentName: null,
      unassignedReason: null,
    } satisfies QueueRequest;
  });

  return insert();
}
