import { NextResponse } from "next/server";
import { getDb } from "@/db/db";
import { listAgentsWithLoad } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = getDb();
    const agents = listAgentsWithLoad(db);
    return NextResponse.json({ agents });
  } catch (err) {
    console.error("Failed to list agents:", err);
    return NextResponse.json(
      { error: "Unable to load agents." },
      { status: 500 }
    );
  }
}
