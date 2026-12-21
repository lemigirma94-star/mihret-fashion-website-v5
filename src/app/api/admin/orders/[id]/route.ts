import { NextRequest, NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { orders, orderItems, products } from "@/db/schema";
import { requireAdmin } from "@/lib/admin";

const STATUS = ["pending", "confirmed", "shipped", "delivered", "cancelled"];
const PAY = ["pending", "paid", "pay-on-delivery", "failed", "refunded"];

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const denied = requireAdmin(req);
  if (denied) return denied;
  const { id } = await ctx.params;
  const oid = Number(id);
  const b = await req.json().catch(() => ({}));
  const patch: Partial<{ status: string; paymentStatus: string }> = {};
  if (b.status !== undefined) {
    if (!STATUS.includes(b.status)) return NextResponse.json({ error: "Bad status" }, { status: 400 });
    patch.status = b.status;
  }
  if (b.paymentStatus !== undefined) {
    if (!PAY.includes(b.paymentStatus)) return NextResponse.json({ error: "Bad payment status" }, { status: 400 });
    patch.paymentStatus = b.paymentStatus;
  }
  if (!Object.keys(patch).length) return NextResponse.json({ error: "Nothing to update" }, { status: 400 });

  await db.transaction(async (tx) => {
    const [cur] = await tx.select().from(orders).where(eq(orders.id, oid)).limit(1);
    if (!cur) throw new Error("not found");
    // Cancelling puts the stock back (once).
    if (patch.status === "cancelled" && cur.status !== "cancelled") {
      const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, oid));
      for (const i of items) {
        if (i.productId) await tx.update(products).set({ stock: sql`${products.stock} + ${i.qty}` }).where(eq(products.id, i.productId));
      }
    }
    await tx.update(orders).set(patch).where(eq(orders.id, oid));
  }).catch((e) => {
    if (String(e.message) === "not found") return;
    throw e;
  });
  return NextResponse.json({ success: true });
}
