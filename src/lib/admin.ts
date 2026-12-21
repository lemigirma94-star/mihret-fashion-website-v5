import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { clientIp, rateLimit } from "./ratelimit";

// Returns a NextResponse to send back when NOT authorised, or null when OK.
export function requireAdmin(req: Request): NextResponse | null {
  const key = process.env.ADMIN_KEY;
  if (!key || key.length < 8) {
    return NextResponse.json({ error: "Admin is disabled: set ADMIN_KEY (8+ chars) in .env" }, { status: 503 });
  }
  if (!rateLimit(`admin:${clientIp(req)}`, 30, 60_000)) {
    return NextResponse.json({ error: "Too many attempts" }, { status: 429 });
  }
  const given = req.headers.get("x-admin-key") ?? "";
  const a = Buffer.from(given);
  const b = Buffer.from(key);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
}
