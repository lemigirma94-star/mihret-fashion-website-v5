// Pure order maths. The server uses the catalogue price, never the price the browser sends.
import { deliveryFee } from "../config/site";

export type CatalogItem = { id: number; name: string; image: string; price: number; stock: number; sizes: string[] };
export type OrderLineInput = { productId: number; size?: string; qty: number };
export type PricedLine = { productId: number; name: string; image: string; size: string; qty: number; price: number };

export class OrderError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export function priceOrder(lines: OrderLineInput[], city: string, catalog: CatalogItem[]) {
  if (!Array.isArray(lines) || lines.length === 0) throw new OrderError("Your bag is empty");
  if (lines.length > 30) throw new OrderError("Too many items in one order");
  const byId = new Map(catalog.map((p) => [p.id, p]));
  const priced: PricedLine[] = [];
  const wanted = new Map<number, number>();

  for (const l of lines) {
    const p = byId.get(Number(l.productId));
    if (!p) throw new OrderError("A product in your bag is no longer available");
    const qty = Number(l.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > 10) throw new OrderError("Invalid quantity");
    const size = l.size && p.sizes.includes(l.size) ? l.size : null;
    if (!size) throw new OrderError(`Invalid size for ${p.name}`);
    wanted.set(p.id, (wanted.get(p.id) ?? 0) + qty);
    priced.push({ productId: p.id, name: p.name, image: p.image, size, qty, price: p.price });
  }
  for (const [id, qty] of wanted) {
    const p = byId.get(id)!;
    if (p.stock < qty) throw new OrderError(`Sorry, only ${p.stock} of "${p.name}" left`, 409);
  }
  const subtotal = priced.reduce((s, i) => s + i.price * i.qty, 0);
  const fee = deliveryFee(city);
  return { items: priced, subtotal, deliveryFee: fee, total: subtotal + fee, wanted };
}
