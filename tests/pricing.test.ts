import { test } from "node:test";
import assert from "node:assert/strict";
import { priceOrder, OrderError, type CatalogItem } from "../src/lib/pricing";

const catalog: CatalogItem[] = [
  { id: 1, name: "A", image: "/a.jpg", price: 5000, stock: 3, sizes: ["S", "M"] },
  { id: 2, name: "B", image: "/b.jpg", price: 4000, stock: 0, sizes: ["M"] },
];

test("uses catalogue price and Addis delivery fee", () => {
  const r = priceOrder([{ productId: 1, size: "M", qty: 2 }], "Addis Ababa", catalog);
  assert.equal(r.subtotal, 10000);
  assert.equal(r.deliveryFee, 200);
  assert.equal(r.total, 10200);
});

test("other cities pay the higher fee", () => {
  assert.equal(priceOrder([{ productId: 1, size: "S", qty: 1 }], "Hawassa", catalog).deliveryFee, 350);
});

test("rejects sold-out, over-stock, bad size, bad qty, unknown product, empty bag", () => {
  const bad = (l: Parameters<typeof priceOrder>[0]) => assert.throws(() => priceOrder(l, "Addis Ababa", catalog), OrderError);
  bad([{ productId: 2, size: "M", qty: 1 }]);
  bad([{ productId: 1, size: "M", qty: 2 }, { productId: 1, size: "S", qty: 2 }]); // 4 > stock 3 across sizes
  bad([{ productId: 1, size: "XL", qty: 1 }]);
  bad([{ productId: 1, size: "M", qty: 0 }]);
  bad([{ productId: 1, size: "M", qty: 99 }]);
  bad([{ productId: 9, size: "M", qty: 1 }]);
  bad([]);
});
