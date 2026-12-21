import { NextResponse } from "next/server";
import { db } from "@/db";
import { products } from "@/db/schema";

export const dynamic = "force-dynamic";

// Public: only what the storefront needs (id, price, old price, stock). Text/images stay in code.
export async function GET() {
  try {
    const rows = await db.select().from(products);
    return NextResponse.json({
      products: rows.map((r) => ({ id: r.id, price: r.price, oldPrice: r.oldPrice, stock: r.stock ?? 0 })),
    });
  } catch {
    return NextResponse.json({ products: [] }); // storefront falls back to built-in catalogue
  }
}
