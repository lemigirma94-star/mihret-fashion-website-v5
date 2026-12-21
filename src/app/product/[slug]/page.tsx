import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { PRODUCTS, formatETB } from "@/data/products";
import { getProductBySlug } from "@/lib/catalog";
import { SITE } from "@/config/site";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = PRODUCTS.find((x) => x.slug === slug);
  if (!p) return { title: "Not found" };
  return {
    title: `${p.name} — ${SITE.name}`,
    description: p.description,
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: { title: p.name, description: p.description, images: [p.image], type: "website" },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  if (!p) notFound();
  const ld = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    image: `${SITE.url}${p.image}`,
    description: p.description,
    offers: { "@type": "Offer", priceCurrency: "ETB", price: p.price, availability: p.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock" },
  };
  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <Link href="/#shop" className="text-sm font-bold text-[#c40e5c] underline">← Back to the shop</Link>
      <div className="mt-4 grid gap-8 md:grid-cols-2">
        <img src={p.image} alt={p.name} className="w-full rounded-3xl object-cover object-top shadow-xl" />
        <div>
          <div className="text-xs font-extrabold uppercase tracking-wider text-[#c40e5c]">{p.category}</div>
          <h1 className="font-serif-d mt-2 text-3xl font-extrabold text-[#4a0626]">{p.name}</h1>
          <div className="text-sm font-bold text-[#c40e5c]">{p.amharic}</div>
          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-2xl font-extrabold text-[#c40e5c]">{formatETB(p.price)}</span>
            {p.oldPrice && <span className="text-gray-400 line-through">{formatETB(p.oldPrice)}</span>}
          </div>
          <p className="mt-4 leading-relaxed text-gray-700">{p.description}</p>
          <p className="mt-3 text-sm text-gray-600">Sizes: {p.sizes.join(", ")} • {p.stock > 0 ? "In stock" : "Sold out"}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/#shop" className="rounded-full bg-[#c40e5c] px-6 py-3 text-sm font-extrabold text-white">Order from the shop</Link>
            <a href={`https://t.me/${SITE.telegram}`} className="rounded-full bg-[#229ED9] px-6 py-3 text-sm font-extrabold text-white">Ask on Telegram ✈️</a>
          </div>
        </div>
      </div>
    </main>
  );
}
