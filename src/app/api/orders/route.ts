import { NextRequest, NextResponse } from "next/server";
import { and, eq, gte, sql } from "drizzle-orm";
import { randomInt } from "node:crypto";
import { db } from "@/db";
import { orders, orderItems, products } from "@/db/schema";
import { getCatalog } from "@/lib/catalog";
import { OrderError, priceOrder } from "@/lib/pricing";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { notifyOwner } from "@/lib/notify";
import { PAYMENT_ACCOUNTS, SITE, type PaymentId } from "@/config/site";

export const dynamic = "force-dynamic";

const METHODS = Object.keys(PAYMENT_ACCOUNTS) as PaymentId[];

function orderNo() {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `MF-${ymd}-${randomInt(100000, 999999)}`;
}

function instructions(method: PaymentId, total: number, number: string, lang: "en" | "am") {
  const acct = PAYMENT_ACCOUNTS[method];
  const tg = `@${SITE.telegram}`;
  if (lang === "am") {
    const amt = `${total.toLocaleString()} ብር`;
    switch (method) {
      case "Telebirr":
        return `${amt} ወደ ${acct} በቴሌብር ይላኩ፣ ማመሳከሪያ: ${number}። ከዚያ ስክሪንሾቱን በቴሌግራም (${tg}) ይላኩልን። ክፍያው ከተረጋገጠ በኋላ ትዕዛዝዎ ይረጋገጣል።`;
      case "CBE Birr":
        return `${amt} ወደ ${acct} (ምህረት ፋሽን) ያስተላልፉ፣ ማመሳከሪያ: ${number}። ከዚያ ደረሰኙን በቴሌግራም (${tg}) ይላኩልን። ክፍያው ከተረጋገጠ በኋላ ትዕዛዝዎ ይረጋገጣል።`;
      case "Amole":
      case "E-Birr":
        return `${amt} ወደ ${acct} በ${method === "Amole" ? "አሞሌ" : "ኢ-ብር"} ይክፈሉ፣ ማመሳከሪያ: ${number}። ማረጋገጫውን በቴሌግራም (${tg}) ይላኩልን።`;
      case "Chapa":
        return `${amt} በቻፓ ደህንነቱ የተጠበቀ ገጽ ይክፈሉ።`;
      default:
        return `ቀሚሱ ሲደርስ ${amt} በጥሬ ገንዘብ ይክፈሉ። ትዕዛዙን ለማረጋገጥ እንደውልልዎታለን።`;
    }
  }
  const amt = `${total.toLocaleString()} ETB`;
  switch (method) {
    case "Telebirr":
      return `Send ${amt} to ${acct} via Telebirr with reference ${number}, then send the screenshot to us on Telegram (${tg}). Your order is confirmed after we verify the payment.`;
    case "CBE Birr":
      return `Transfer ${amt} to ${acct} (Mihret Fashion) with reference ${number}, then send the receipt on Telegram (${tg}). Your order is confirmed after we verify the payment.`;
    case "Amole":
    case "E-Birr":
      return `Pay ${amt} with ${method} to ${acct} using reference ${number}, then send the confirmation on Telegram (${tg}).`;
    case "Chapa":
      return `Complete your ${amt} payment on the secure Chapa page.`;
    default:
      return `Pay ${amt} in cash when your dress arrives. We will call you to confirm the order.`;
  }
}

async function startChapa(o: { number: string; total: number; name: string; phone: string }) {
  const secret = process.env.CHAPA_SECRET_KEY;
  if (!secret) throw new OrderError("Chapa is not set up yet. Please choose another payment method.", 503);
  const base = process.env.NEXT_PUBLIC_SITE_URL || SITE.url;
  const r = await fetch("https://api.chapa.co/v1/transaction/initialize", {
    method: "POST",
    headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      amount: String(o.total),
      currency: "ETB",
      first_name: o.name.split(" ")[0] || "Customer",
      last_name: o.name.split(" ").slice(1).join(" ") || "-",
      phone_number: o.phone,
      tx_ref: o.number,
      callback_url: `${base}/api/payments/chapa/verify`,
      return_url: `${base}/?paid=${encodeURIComponent(o.number)}`,
      customization: { title: "Mihret Fashion" },
    }),
    signal: AbortSignal.timeout(10000),
  });
  const j = await r.json().catch(() => ({}));
  const url = j?.data?.checkout_url as string | undefined;
  if (!r.ok || !url) throw new OrderError("Could not start the Chapa payment. Please try again or choose another method.", 502);
  return url;
}

export async function POST(req: NextRequest) {
  if (!rateLimit(`order:${clientIp(req)}`, 8, 10 * 60_000)) {
    return NextResponse.json({ error: "Too many orders from this connection. Please try again later." }, { status: 429 });
  }
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const customerName = str(body.customerName, 100);
  const phone = str(body.phone, 20).replace(/\s/g, "");
  const city = str(body.city, 60);
  const address = str(body.address, 300);
  const notes = str(body.notes, 500) || null;
  const paymentPhone = str(body.paymentPhone, 20) || null;
  const paymentMethod = str(body.paymentMethod, 30) as PaymentId;
  const lang: "en" | "am" = body.lang === "am" ? "am" : "en";

  if (!customerName || !city || !address) return NextResponse.json({ error: "Please fill name, city and address" }, { status: 400 });
  if (!/^(\+251|0)[79]\d{8}$/.test(phone)) return NextResponse.json({ error: "Phone must be like 0911 123 456" }, { status: 400 });
  if (!METHODS.includes(paymentMethod) || !PAYMENT_ACCOUNTS[paymentMethod]) {
    return NextResponse.json({ error: "That payment method is not available" }, { status: 400 });
  }

  const number = orderNo();
  try {
    const catalog = await getCatalog();
    const lines = Array.isArray(body.items)
      ? (body.items as Record<string, unknown>[]).map((i) => ({ productId: Number(i.productId), size: String(i.size ?? ""), qty: Number(i.qty) }))
      : [];
    const priced = priceOrder(lines, city, catalog);

    const orderId = await db.transaction(async (tx) => {
      // Reserve stock atomically; fails (and rolls back) if someone else bought the last one.
      for (const [id, qty] of priced.wanted) {
        const ok = await tx
          .update(products)
          .set({ stock: sql`${products.stock} - ${qty}` })
          .where(and(eq(products.id, id), gte(products.stock, qty)))
          .returning({ id: products.id });
        if (ok.length === 0) throw new OrderError("Sorry, an item just sold out. Please refresh and try again.", 409);
      }
      const [row] = await tx
        .insert(orders)
        .values({
          orderNumber: number,
          customerName,
          phone,
          city,
          address,
          subtotal: priced.subtotal,
          deliveryFee: priced.deliveryFee,
          total: priced.total,
          paymentMethod,
          paymentPhone,
          paymentStatus: paymentMethod === "Cash on Delivery" ? "pay-on-delivery" : "pending",
          status: "pending",
          notes,
        })
        .returning({ id: orders.id });
      await tx.insert(orderItems).values(
        priced.items.map((i) => ({
          orderId: row.id,
          productId: i.productId,
          productName: i.name,
          productImage: i.image,
          size: i.size,
          qty: i.qty,
          price: i.price,
        }))
      );
      return row.id;
    });

    let payUrl: string | null = null;
    if (paymentMethod === "Chapa") {
      try {
        payUrl = await startChapa({ number, total: priced.total, name: customerName, phone });
      } catch (e) {
        // Order is saved; tell the customer how to finish instead of losing it.
        console.error("chapa init failed", e);
      }
    }

    void notifyOwner(
      `🛍 New order ${number}\n${customerName} • ${phone}\n${city}: ${address}\n${priced.items.map((i) => `${i.qty}× ${i.name} (${i.size})`).join("\n")}\nTotal ${priced.total} ETB via ${paymentMethod}`
    );

    return NextResponse.json({
      success: true,
      orderNumber: number,
      orderId,
      subtotal: priced.subtotal,
      deliveryFee: priced.deliveryFee,
      total: priced.total,
      paymentMethod,
      payUrl,
      message:
        paymentMethod === "Chapa" && !payUrl
          ? lang === "am" ? `ትዕዛዝዎ ተመዝግቧል። የቻፓ ገጹን አሁን መክፈት አልቻልንም — ትዕዛዝ ${number} ብለው በቴሌግራም (@${SITE.telegram}) ይላኩልን፣ የክፍያ ሊንክ እንልካለን።` : `Your order is saved. We could not open the Chapa page just now — message us on Telegram (@${SITE.telegram}) with order ${number} and we will send a payment link.`
          : instructions(paymentMethod, priced.total, number, lang),
    });
  } catch (e) {
    if (e instanceof OrderError) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error("order failed", e);
    // Never pretend the order worked.
    return NextResponse.json(
      { error: `We could not save your order right now. Please try again, or order on Telegram (@${SITE.telegram}).` },
      { status: 503 }
    );
  }
}
