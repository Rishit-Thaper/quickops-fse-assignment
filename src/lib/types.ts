export const SKILLS = ["api", "ui", "data", "security"] as const;
export type Skill = (typeof SKILLS)[number];

export const PRIORITIES = [1, 2, 3] as const;
export type Priority = (typeof PRIORITIES)[number];

export type UnassignedReason = "no_matching_skill" | "no_capacity";

export interface Agent {
  id: string;
  name: string;
  skills: Skill[];
  capacityPoints: number;
}

export interface SeedFile {
  agents: Agent[];
  requests: Array<{
    id: string;
    title: string;
    priority: Priority;
    createdAt: string;
    skill: Skill;
    effortPoints: number;
  }>;
}

export interface AgentWithLoad extends Agent {
  assignedPoints: number;
  remainingPoints: number;
  assignedCount: number;
}

export interface QueueRequest {
  id: string;
  title: string;
  priority: Priority;
  skill: Skill;
  effortPoints: number;
  createdAt: string;
  assignedAgentId: string | null;
  assignedAgentName: string | null;
  unassignedReason: UnassignedReason | null;
}

export interface CreateRequestInput {
  title: string;
  priority: Priority;
  skill: Skill;
  effortPoints: number;
}

export interface AssignmentResult {
  newlyAssignedCount: number;
  unassignedIds: string[];
}

export const ASSIGNMENT_STATUSES = [
  "all",
  "assigned",
  "unassigned",
  "pending",
  "no_matching_skill",
  "no_capacity",
] as const;

export type AssignmentStatusFilter = (typeof ASSIGNMENT_STATUSES)[number];

export interface RequestFilters {
  priority?: Priority | "all";
  status?: AssignmentStatusFilter;
}

export interface AgentRow {
  id: string;
  name: string;
  skills: string;
  capacity_points: number;
  assigned_points: number;
  assigned_count: number;
}

export interface RequestRow {
  id: string;
  title: string;
  priority: number;
  skill: string;
  effort_points: number;
  created_at: string;
  assigned_agent_id: string | null;
  assigned_agent_name: string | null;
  unassigned_reason: string | null;
}
