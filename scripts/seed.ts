// Usage: npm run seed   (needs DATABASE_URL). Safe to re-run: existing rows keep their price/stock.
import { pool, db } from "../src/db/index";
import { sql } from "drizzle-orm";
import { products } from "../src/db/schema";
import { PRODUCTS } from "../src/data/products";

async function main() {
  const DEFAULT_STOCK = Number(process.env.SEED_STOCK ?? 10);

  await db
    .insert(products)
    .values(
      PRODUCTS.map((p) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        description: p.description,
        price: p.price,
        oldPrice: p.oldPrice ?? null,
        color: p.color,
        category: p.category,
        image: p.image,
        sizes: p.sizes,
        rating: String(p.rating ?? 0),
        reviewsCount: p.reviews ?? 0,
        isNew: !!p.isNew,
        isBestSeller: !!p.isBestSeller,
        stock: DEFAULT_STOCK,
        tibeb: p.tibeb,
      }))
    )
    .onConflictDoNothing();
  await db.execute(sql`select setval(pg_get_serial_sequence('products','id'), (select max(id) from products))`);
  console.log(`Seeded ${PRODUCTS.length} products (stock ${DEFAULT_STOCK} each, existing rows untouched).`);
  await pool.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
