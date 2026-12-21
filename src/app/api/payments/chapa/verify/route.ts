import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";

export const dynamic = "force-dynamic";

// Chapa calls this after payment. We never trust the callback itself:
// we ask Chapa's API whether the transaction really succeeded and for the right amount.
async function verify(txRef: string) {
  const secret = process.env.CHAPA_SECRET_KEY;
  if (!secret || !txRef) return NextResponse.json({ error: "Not configured" }, { status: 400 });
  const [order] = await db.select().from(orders).where(eq(orders.orderNumber, txRef)).limit(1);
  if (!order) return NextResponse.json({ error: "Unknown order" }, { status: 404 });
  const r = await fetch(`https://api.chapa.co/v1/transaction/verify/${encodeURIComponent(txRef)}`, {
    headers: { Authorization: `Bearer ${secret}` },
    signal: AbortSignal.timeout(10000),
  });
  const j = await r.json().catch(() => ({}));
  const paid = r.ok && j?.data?.status === "success" && Number(j?.data?.amount) >= order.total;
  if (paid) {
    await db.update(orders).set({ paymentStatus: "paid", paymentRef: String(j.data.reference ?? "") || null }).where(eq(orders.id, order.id));
  }
  return NextResponse.json({ paid });
}

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  return verify(url.searchParams.get("tx_ref") ?? url.searchParams.get("trx_ref") ?? "");
}
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  return verify(String(body.tx_ref ?? body.trx_ref ?? ""));
}
