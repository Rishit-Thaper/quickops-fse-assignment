import type Database from "better-sqlite3";
import {
  compareIds,
  compareQueueOrder,
  listAgentsWithLoad,
} from "@/lib/queries";
import type {
  AssignmentResult,
  Priority,
  Skill,
  UnassignedReason,
} from "@/lib/types";

interface UnassignedRequestRow {
  id: string;
  priority: number;
  created_at: string;
  skill: string;
  effort_points: number;
}

export function runAssignment(db: Database.Database): AssignmentResult {
  const assignmentTransaction = db.transaction(() => {
    const agents = listAgentsWithLoad(db).map((agent) => ({
      ...agent,
      skillSet: new Set<Skill>(agent.skills),
    }));

    const pendingRows = (
      db
        .prepare(
          `
          SELECT id, priority, created_at, skill, effort_points
          FROM requests
          WHERE assigned_agent_id IS NULL
          `
        )
        .all() as UnassignedRequestRow[]
    ).map((row) => ({
      id: row.id,
      priority: row.priority as Priority,
      createdAt: row.created_at,
      skill: row.skill as Skill,
      effortPoints: row.effort_points,
    }));

    pendingRows.sort(compareQueueOrder);

    const markAssigned = db.prepare(`
      UPDATE requests
      SET assigned_agent_id = @agentId, unassigned_reason = NULL
      WHERE id = @id
    `);

    const markUnassigned = db.prepare(`
      UPDATE requests
      SET assigned_agent_id = NULL, unassigned_reason = @reason
      WHERE id = @id
    `);

    let newlyAssignedCount = 0;
    const unassignedIds: string[] = [];

    for (const req of pendingRows) {
      const skilledAgents = agents.filter((agent) =>
        agent.skillSet.has(req.skill)
      );

      if (skilledAgents.length === 0) {
        markUnassigned.run({
          id: req.id,
          reason: "no_matching_skill" satisfies UnassignedReason,
        });
        unassignedIds.push(req.id);
        continue;
      }

      const eligibleAgents = skilledAgents.filter(
        (agent) => agent.remainingPoints >= req.effortPoints
      );

      if (eligibleAgents.length === 0) {
        markUnassigned.run({
          id: req.id,
          reason: "no_capacity" satisfies UnassignedReason,
        });
        unassignedIds.push(req.id);
        continue;
      }

      // pick the agent with the most capacity left after taking this request;
      // if tied, break that by lowest agent ID.
      eligibleAgents.sort((a, b) => {
        const leftA = a.remainingPoints - req.effortPoints;
        const leftB = b.remainingPoints - req.effortPoints;
        if (leftA !== leftB) {
          return leftB - leftA;
        }
        return compareIds(a.id, b.id);
      });

      const chosen = eligibleAgents[0];
      chosen.remainingPoints -= req.effortPoints;

      markAssigned.run({
        id: req.id,
        agentId: chosen.id,
      });
      newlyAssignedCount += 1;
    }

    return { newlyAssignedCount, unassignedIds };
  });

  return assignmentTransaction();
}
