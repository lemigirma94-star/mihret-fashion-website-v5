// Single place for business details. Override with NEXT_PUBLIC_* env vars (see .env.example).
// Anything left empty is hidden from the site instead of showing a fake value.
const env = (v: string | undefined, fallback = "") => (v && v.trim() ? v.trim() : fallback);

export const SITE = {
  name: "Mihret Fashion",
  url: env(process.env.NEXT_PUBLIC_SITE_URL, "http://localhost:3000"),
  phone: env(process.env.NEXT_PUBLIC_PHONE, "+251 911 123 456"),
  email: env(process.env.NEXT_PUBLIC_EMAIL, "info@mihretfashion.com"),
  telegram: env(process.env.NEXT_PUBLIC_TELEGRAM, "mihretfashion"), // handle without @
  address: env(process.env.NEXT_PUBLIC_ADDRESS, "Bole Road, Friendship Center, Addis Ababa"),
  hours: env(process.env.NEXT_PUBLIC_HOURS, "Mon–Sat 9:00–20:00 • Sun 12:00–18:00"),
  // Only shown when you set them to numbers you can prove (empty = hidden)
  stats: {
    customers: env(process.env.NEXT_PUBLIC_STAT_CUSTOMERS),
    cities: env(process.env.NEXT_PUBLIC_STAT_CITIES),
  },
  // Testimonials are hidden unless you set this to "1" AND replace the sample text with real ones
  showReviews: process.env.NEXT_PUBLIC_SHOW_REVIEWS === "1",
  // Optional notes under the delivery prices and your exchange policy. Empty = not shown. Only write what is true.
  deliveryNoteAddis: env(process.env.NEXT_PUBLIC_DELIVERY_NOTE_ADDIS),
  deliveryNoteOther: env(process.env.NEXT_PUBLIC_DELIVERY_NOTE_OTHER),
  exchange: env(process.env.NEXT_PUBLIC_EXCHANGE_POLICY),
  delivery: { addis: 200, other: 350 },
} as const;

export type PaymentId = "Telebirr" | "CBE Birr" | "Chapa" | "Amole" | "E-Birr" | "Cash on Delivery";

// Account numbers come from env. A method with no number is not offered to customers.
export const PAYMENT_ACCOUNTS: Record<PaymentId, string> = {
  Telebirr: env(process.env.NEXT_PUBLIC_PAY_TELEBIRR),
  "CBE Birr": env(process.env.NEXT_PUBLIC_PAY_CBE),
  Chapa: process.env.NEXT_PUBLIC_CHAPA_ENABLED === "1" ? "online" : "",
  Amole: env(process.env.NEXT_PUBLIC_PAY_AMOLE),
  "E-Birr": env(process.env.NEXT_PUBLIC_PAY_EBIRR),
  "Cash on Delivery": "cash",
};

export const deliveryFee = (city: string) =>
  city.trim().toLowerCase().includes("addis") ? SITE.delivery.addis : SITE.delivery.other;
