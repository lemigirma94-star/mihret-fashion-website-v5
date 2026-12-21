import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { contacts } from "@/db/schema";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { notifyOwner } from "@/lib/notify";

export async function POST(req: NextRequest) {
  if (!rateLimit(`contact:${clientIp(req)}`, 5, 10 * 60_000)) {
    return NextResponse.json({ error: "Too many messages. Please try again later." }, { status: 429 });
  }
  const b = await req.json().catch(() => null);
  if (!b) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  // Honeypot: real people never fill the hidden "website" field.
  if (b.website) return NextResponse.json({ success: true, message: "Thank you!" });
  const s = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
  const name = s(b.name, 100), phone = s(b.phone, 20), message = s(b.message, 2000);
  if (!name || !phone || !message) return NextResponse.json({ error: "All fields required" }, { status: 400 });
  try {
    await db.insert(contacts).values({ name, phone, message });
  } catch (e) {
    console.error("contact save failed", e);
    return NextResponse.json({ error: "Could not send your message. Please call or message us on Telegram." }, { status: 503 });
  }
  void notifyOwner(`✉️ New message from ${name} (${phone}):\n${message}`);
  return NextResponse.json({ success: true, message: "Thank you! We will call you back soon. አመሰግናለሁ!" });
}
