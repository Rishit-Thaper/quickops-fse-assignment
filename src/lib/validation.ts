import {
  SKILLS,
  type CreateRequestInput,
  type Priority,
  type Skill,
} from "@/lib/types";

export const TITLE_MIN_LENGTH = 3;
export const TITLE_MAX_LENGTH = 120;
export const EFFORT_MIN = 1;
export const EFFORT_MAX = 5;

export interface ValidationErrors {
  title?: string;
  priority?: string;
  skill?: string;
  effortPoints?: string;
}

export type ValidationResult =
  | { ok: true; data: CreateRequestInput }
  | { ok: false; errors: ValidationErrors };

function parseStrictInt(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isInteger(value) ? value : null;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isInteger(parsed) ? parsed : null;
  }
  return null;
}

export function validateCreateRequest(raw: unknown): ValidationResult {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {
      ok: false,
      errors: { title: "Request body must be a JSON object." },
    };
  }

  const input = raw as Record<string, unknown>;
  const errors: ValidationErrors = {};

  const title = typeof input.title === "string" ? input.title.trim() : "";
  if (title.length < TITLE_MIN_LENGTH || title.length > TITLE_MAX_LENGTH) {
    errors.title = `Title must be between ${TITLE_MIN_LENGTH} and ${TITLE_MAX_LENGTH} characters.`;
  }

  const priority = parseStrictInt(input.priority);
  if (priority === null || priority < 1 || priority > 3) {
    errors.priority = "Priority must be an integer from 1 to 3 (1 is highest).";
  }

  const skill =
    typeof input.skill === "string" ? input.skill.trim().toLowerCase() : "";
  if (!(SKILLS as readonly string[]).includes(skill)) {
    errors.skill = `Skill must be one of: ${SKILLS.join(", ")}.`;
  }

  const effortPoints = parseStrictInt(input.effortPoints);
  if (
    effortPoints === null ||
    effortPoints < EFFORT_MIN ||
    effortPoints > EFFORT_MAX
  ) {
    errors.effortPoints = `Effort must be an integer from ${EFFORT_MIN} to ${EFFORT_MAX} points.`;
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    data: {
      title,
      priority: priority as Priority,
      skill: skill as Skill,
      effortPoints: effortPoints as number,
    },
  };
}
