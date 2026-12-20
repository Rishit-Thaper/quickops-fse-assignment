import { NextResponse } from "next/server";
import { runAssignment } from "@/lib/assignment";
import { getDb } from "@/db/db";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const db = getDb();
    const result = runAssignment(db);
    return NextResponse.json(result);
  } catch (err) {
    console.error("Failed to run assignment:", err);
    return NextResponse.json(
      { error: "Unable to run assignment." },
      { status: 500 }
    );
  }
}
