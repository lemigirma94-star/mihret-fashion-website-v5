import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";
import { requireAdmin } from "@/lib/admin";

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const denied = requireAdmin(req);
  if (denied) return denied;
  const { id } = await ctx.params;
  const b = await req.json().catch(() => ({}));
  const patch: Partial<{ price: number; oldPrice: number | null; stock: number }> = {};
  const int = (v: unknown) => (Number.isInteger(Number(v)) && Number(v) >= 0 ? Number(v) : null);
  if (b.price !== undefined) { const v = int(b.price); if (v === null || v < 1) return NextResponse.json({ error: "Bad price" }, { status: 400 }); patch.price = v; }
  if (b.stock !== undefined) { const v = int(b.stock); if (v === null) return NextResponse.json({ error: "Bad stock" }, { status: 400 }); patch.stock = v; }
  if (b.oldPrice !== undefined) { patch.oldPrice = b.oldPrice === null || b.oldPrice === "" ? null : int(b.oldPrice); }
  if (!Object.keys(patch).length) return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  await db.update(products).set(patch).where(eq(products.id, Number(id)));
  return NextResponse.json({ success: true });
}
