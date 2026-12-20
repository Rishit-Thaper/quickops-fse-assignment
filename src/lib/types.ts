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
