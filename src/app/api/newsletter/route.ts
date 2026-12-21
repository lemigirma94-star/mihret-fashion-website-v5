import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { newsletter } from "@/db/schema";
import { clientIp, rateLimit } from "@/lib/ratelimit";

export async function POST(req: NextRequest) {
  if (!rateLimit(`news:${clientIp(req)}`, 5, 10 * 60_000)) {
    return NextResponse.json({ error: "Too many attempts. Please try again later." }, { status: 429 });
  }
  const b = await req.json().catch(() => null);
  if (b?.website) return NextResponse.json({ success: true, message: "Subscribed!" });
  const email = typeof b?.email === "string" ? b.email.trim().toLowerCase().slice(0, 200) : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "Valid email required" }, { status: 400 });
  try {
    await db.insert(newsletter).values({ email }).onConflictDoNothing();
  } catch (e) {
    console.error("newsletter save failed", e);
    return NextResponse.json({ error: "Could not subscribe right now. Please try again later." }, { status: 503 });
  }
  return NextResponse.json({ success: true, message: "Subscribed! Thank you." });
}
