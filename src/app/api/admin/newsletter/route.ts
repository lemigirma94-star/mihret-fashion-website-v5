import { NextRequest, NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { newsletter } from "@/db/schema";
import { requireAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const denied = requireAdmin(req);
  if (denied) return denied;
  const rows = await db.select().from(newsletter).orderBy(desc(newsletter.createdAt)).limit(500);
  return NextResponse.json({ rows });
}
