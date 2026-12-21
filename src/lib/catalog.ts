import { eq } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";
import { PRODUCTS } from "@/data/products";
import type { CatalogItem } from "./pricing";

// Catalogue used for pricing/stock. Database is the source of truth once seeded (npm run seed).
export async function getCatalog(): Promise<CatalogItem[]> {
  const rows = await db.select().from(products);
  if (rows.length === 0) throw new Error("Products table is empty. Run: npm run seed");
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    image: r.image,
    price: r.price,
    stock: r.stock ?? 0,
    sizes: (r.sizes as string[] | null) ?? ["S", "M", "L", "XL"],
  }));
}

export async function getProductBySlug(slug: string) {
  const fromStatic = PRODUCTS.find((p) => p.slug === slug) ?? null;
  try {
    const [row] = await db.select().from(products).where(eq(products.slug, slug)).limit(1);
    if (row && fromStatic) return { ...fromStatic, price: row.price, oldPrice: row.oldPrice ?? undefined, stock: row.stock ?? 0 };
  } catch {
    /* no DB: fall back to static */
  }
  return fromStatic ? { ...fromStatic, stock: 99 } : null;
}
