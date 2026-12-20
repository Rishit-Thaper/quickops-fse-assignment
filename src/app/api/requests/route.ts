import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db/db";
import { createRequest, listRequests } from "@/lib/queries";
import {
  ASSIGNMENT_STATUSES,
  type AssignmentStatusFilter,
  type Priority,
} from "@/lib/types";
import { validateCreateRequest } from "@/lib/validation";

export const dynamic = "force-dynamic";

function parsePriorityParam(value: string | null): Priority | "all" | null {
  if (!value || value === "all") {
    return "all";
  }
  if (value === "1" || value === "2" || value === "3") {
    return Number(value) as Priority;
  }
  return null;
}

function parseStatusParam(value: string | null): AssignmentStatusFilter | null {
  if (!value) {
    return "all";
  }
  if ((ASSIGNMENT_STATUSES as readonly string[]).includes(value)) {
    return value as AssignmentStatusFilter;
  }
  return null;
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;

  const priority = parsePriorityParam(searchParams.get("priority"));
  if (priority === null) {
    return NextResponse.json(
      { error: "Invalid priority filter. Use 1, 2, 3, or all." },
      { status: 400 }
    );
  }

  const status = parseStatusParam(searchParams.get("status"));
  if (status === null) {
    return NextResponse.json(
      {
        error: `Invalid status filter. Use one of: ${ASSIGNMENT_STATUSES.join(", ")}.`,
      },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const requests = listRequests(db, { priority, status });
    return NextResponse.json({ requests });
  } catch (err) {
    console.error("Failed to list requests:", err);
    return NextResponse.json(
      { error: "Unable to load requests." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON." },
      { status: 400 }
    );
  }

  const validation = validateCreateRequest(body);
  if (!validation.ok) {
    return NextResponse.json(
      {
        error: "Please fix the invalid fields and try again.",
        fieldErrors: validation.errors,
      },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const created = createRequest(db, validation.data);
    return NextResponse.json({ request: created }, { status: 201 });
  } catch (err) {
    console.error("Failed to create request:", err);
    return NextResponse.json(
      { error: "Unable to save request." },
      { status: 500 }
    );
  }
}
