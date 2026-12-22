"use client";

import { useEffect, useMemo, useState } from "react";
import { PRODUCTS as STATIC_PRODUCTS, CATEGORIES, COLORS, formatETB, type ProductType } from "@/data/products";
import { AM } from "@/i18n/am";
import { SITE, PAYMENT_ACCOUNTS, deliveryFee, type PaymentId } from "@/config/site";

type CartItem = { id: number; size: string; qty: number };
type Live = { id: number; price: number; oldPrice: number | null; stock: number };

const ALL_PAYMENTS: { id: PaymentId; tagline: string; color: string; bg: string; account: string; how: string; icon: string }[] = [
  { id: "Telebirr", tagline: "Pay with your phone", color: "#0a7a3d", bg: "#e6f6ec", account: "", how: "Dial *127# → Send Money → Enter our number → Confirm. Send the screenshot to us on Telegram.", icon: "T" },
  { id: "CBE Birr", tagline: "Commercial Bank of Ethiopia", color: "#5b1a9e", bg: "#f0e6ff", account: "", how: "CBE App → Transfer → To account Mihret Fashion. Keep receipt & send photo.", icon: "C" },
  { id: "Chapa", tagline: "Cards • Banks • Wallet", color: "#0a4fd6", bg: "#e6efff", account: "", how: "You will be taken to the secure Chapa page. Pay with any bank, card or wallet.", icon: "₵" },
  { id: "Amole", tagline: "Dashen Amole wallet", color: "#b77900", bg: "#fff5d6", account: "", how: "Amole App → Send to 0911 123 456 → Confirm with PIN.", icon: "A" },
  { id: "E-Birr", tagline: "Fast mobile money", color: "#d65400", bg: "#ffedde", account: "", how: "E-Birr App → Send Money → Our merchant number → Confirm.", icon: "E" },
  { id: "Cash on Delivery", tagline: "Pay at your door", color: "#7a0a3d", bg: "#ffe0ea", account: "", how: "Inspect your netela first, then pay cash to our delivery rider.", icon: "◉" },
];

const PAYMENTS = ALL_PAYMENTS.map((p) => ({
  ...p,
  account: p.id === "Chapa" ? "Secure online payment" : p.id === "Cash on Delivery" ? "Cash in ETB" : PAYMENT_ACCOUNTS[p.id],
  how: p.id === "Chapa" ? "Pay on Chapa's secure page with any bank, card or wallet." : p.how.replace(/0911 123 456/g, PAYMENT_ACCOUNTS[p.id]),
})).filter((p) => PAYMENT_ACCOUNTS[p.id]);

const CITIES = ["Addis Ababa", "Adama", "Hawassa", "Bahir Dar", "Mekelle", "Gondar", "Dire Dawa", "Jimma", "Hosanna", "Other"];

function Stars({ v }: { v: number }) {
  return (
    <div className="flex items-center gap-0.5" aria-label={`${v} stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={`text-[13px] ${i <= Math.round(v) ? "text-amber-400" : "text-gray-300"}`}>★</span>
      ))}
    </div>
  );
}

function SectionHead({ kicker, title, sub }: { kicker: string; title: string; sub?: string }) {
  return (
    <div className="mx-auto mb-10 max-w-2xl text-center">
      <div className="mb-3 flex items-center justify-center gap-3">
        <span className="h-[2px] w-12 bg-gradient-to-r from-transparent to-[#f2559b]" />
        <span className="text-[11px] font-bold uppercase tracking-[0.25em] text-[#c40e5c]">{kicker}</span>
        <span className="h-[2px] w-12 bg-gradient-to-l from-transparent to-[#f2559b]" />
      </div>
      <h2 className="font-serif-d text-3xl font-extrabold text-[#7a0a3d] sm:text-4xl lg:text-[42px]">{title}</h2>
      {sub && <p className="mt-3 text-[15px] text-[#7a0a3d]/70">{sub}</p>}
    </div>
  );
}

export default function MihretApp() {
  const [lang, setLang] = useState<"en" | "am">("en");
  useEffect(() => {
    try { if (localStorage.getItem("mf-lang") === "am") setLang("am"); } catch {}
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang === "am" ? "am" : "en";
    try { localStorage.setItem("mf-lang", lang); } catch {}
  }, [lang]);
  const t = (k: string) => (lang === "am" ? AM[k] ?? k : k);
  // Translate known server messages (they arrive in English).
  const tr = (m: string) =>
    lang !== "am" ? m
    : m.startsWith("We could not save your order right now") ? `ትዕዛዝዎን አሁን ማስቀመጥ አልቻልንም። እባክዎ እንደገና ይሞክሩ ወይም በቴሌግራም (@${SITE.telegram}) ይዘዙ።`
    : /^Sorry, only \d+ of/.test(m) ? `ይቅርታ፣ ከዚህ ቀሚስ የቀሩት ጥቂት ናቸው። እባክዎ ብዛቱን ይቀንሱ።`
    : AM[m] ?? m;
  const nm = (p: { name: string; amharic: string }) => (lang === "am" ? p.amharic : p.name);
  const money = (n: number) => (lang === "am" ? `${n.toLocaleString("en-ET")} ብር` : formatETB(n));
  const [live, setLive] = useState<Live[]>([]);
  const PRODUCTS = useMemo<(ProductType & { stock?: number })[]>(
    () =>
      STATIC_PRODUCTS.map((p) => {
        const l = live.find((x) => x.id === p.id);
        return l ? { ...p, price: l.price, oldPrice: l.oldPrice ?? undefined, stock: l.stock } : p;
      }),
    [live]
  );
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [wishlist, setWishlist] = useState<number[]>([]);
  const [cat, setCat] = useState<string>("All Netela");
  const [color, setColor] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("featured");
  const [maxPrice, setMaxPrice] = useState(7000);
  const [cartOpen, setCartOpen] = useState(false);
  const [quick, setQuick] = useState<ProductType | null>(null);
  const [quickSize, setQuickSize] = useState("M");
  const [quickQty, setQuickQty] = useState(1);
  const [withNetela, setWithNetela] = useState(false);
  const quickVariant = quick ? PRODUCTS.find((x) => x.netelaOf === quick.id) : undefined;
  const qi = (quick && withNetela && quickVariant ? quickVariant : quick) as ProductType & { stock?: number };
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  const [form, setForm] = useState({ name: "", phone: "", city: "Addis Ababa", address: "", notes: "" });
  const [payMethod, setPayMethod] = useState<PaymentId>("Telebirr");
  const [payPhone, setPayPhone] = useState("");
  const [placing, setPlacing] = useState(false);
  const [orderResult, setOrderResult] = useState<{ orderNumber: string; total: number; message: string; method: string } | null>(null);

  const [contact, setContact] = useState({ name: "", phone: "", message: "" });
  const [contactMsg, setContactMsg] = useState<string | null>(null);
  const [newsEmail, setNewsEmail] = useState("");
  const [newsMsg, setNewsMsg] = useState<string | null>(null);
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    try {
      const c = localStorage.getItem("mihret-cart");
      if (c) setCart(JSON.parse(c));
      const w = localStorage.getItem("mihret-wish");
      if (w) setWishlist(JSON.parse(w));
    } catch {}
    const onScroll = () => setShowTop(window.scrollY > 700);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    try { localStorage.setItem("mihret-cart", JSON.stringify(cart)); } catch {}
  }, [cart]);
  useEffect(() => {
    try { localStorage.setItem("mihret-wish", JSON.stringify(wishlist)); } catch {}
  }, [wishlist]);

  useEffect(() => {
    const overlayOpen = cartOpen || checkoutOpen || quick !== null || mobileMenu || searchOpen;
    document.body.style.overflow = overlayOpen ? "hidden" : "";

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setCartOpen(false);
      setCheckoutOpen(false);
      setQuick(null);
      setMobileMenu(false);
      setSearchOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [cartOpen, checkoutOpen, quick, mobileMenu, searchOpen]);

  useEffect(() => {
    fetch("/api/products")
      .then((r) => (r.ok ? r.json() : { products: [] }))
      .then((d) => setLive(d.products ?? []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  const filtered = useMemo(() => {
    let list = PRODUCTS.filter((p) => !p.netelaOf); // netela variants live inside their dress's popup
    if (cat !== "All Netela") list = list.filter((p) => p.category === cat);
    if (color !== "all") list = list.filter((p) => p.color === color);
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter((p) => (p.name + " " + p.amharic + " " + p.tibeb + " " + p.category).toLowerCase().includes(q));
    }
    list = list.filter((p) => p.price <= maxPrice);
    if (sort === "low") list.sort((a, b) => a.price - b.price);
    if (sort === "high") list.sort((a, b) => b.price - a.price);
    if (sort === "rating") list.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    if (sort === "new") list.sort((a, b) => Number(b.isNew ?? false) - Number(a.isNew ?? false));
    return list;
  }, [PRODUCTS, cat, color, query, sort, maxPrice]);

  const cartDetailed = useMemo(
    () =>
      cart
        .map((c) => ({ ...c, product: PRODUCTS.find((p) => p.id === c.id)! }))
        .filter((c) => c.product),
    [cart, PRODUCTS]
  );
  const subtotal = cartDetailed.reduce((s, c) => s + c.product.price * c.qty, 0);
  const delivery = cartDetailed.length === 0 ? 0 : deliveryFee(form.city);
  const total = subtotal + delivery;
  const cartCount = cart.reduce((s, c) => s + c.qty, 0);

  const addToCart = (id: number, size = "M", qty = 1) => {
    const prod = PRODUCTS.find((x) => x.id === id);
    const inBag = cart.filter((c) => c.id === id).reduce((n, c) => n + c.qty, 0);
    if (prod?.stock !== undefined && inBag + qty > prod.stock) {
      setToast(prod.stock === 0 ? t("Sorry, this dress is sold out") : lang === "am" ? `${prod.stock} ብቻ ቀርተዋል` : `Only ${prod.stock} left in stock`);
      return;
    }
    setCart((prev) => {
      const ex = prev.find((c) => c.id === id && c.size === size);
      if (ex) return prev.map((c) => (c.id === id && c.size === size ? { ...c, qty: c.qty + qty } : c));
      return [...prev, { id, size, qty }];
    });
    const p = PRODUCTS.find((x) => x.id === id);
    setToast(lang === "am" ? `“${p ? nm(p) : ""}” (${size}) ወደ ቦርሳ ተጨምሯል` : `Added “${p?.name}” (${size}) to bag`);
  };

  const toggleWish = (id: number) => {
    setWishlist((w) => (w.includes(id) ? w.filter((x) => x !== id) : [...w, id]));
  };

  const placeOrder = async () => {
    if (!form.name.trim() || !form.phone.trim() || !form.address.trim()) {
      setToast(t("Please fill name, phone and address"));
      return;
    }
    if (!/^0[79]\d{8}$/.test(form.phone.replace(/\s/g, ""))) {
      setToast(t("Phone must be like 0911 123 456"));
      return;
    }
    if (cartDetailed.length === 0) return;
    setPlacing(true);
    setOrderError(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // Prices are NOT sent: the server looks them up itself.
        body: JSON.stringify({
          customerName: form.name,
          phone: form.phone,
          city: form.city,
          address: form.address,
          notes: form.notes,
          paymentMethod: payMethod,
          lang,
          paymentPhone: payPhone,
          items: cartDetailed.map((c) => ({ productId: c.product.id, size: c.size, qty: c.qty })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "We could not place your order. Please try again.");
      setCart([]);
      if (data.payUrl) {
        window.location.href = data.payUrl;
        return;
      }
      setOrderResult({ orderNumber: data.orderNumber, total: data.total, message: data.message, method: payMethod });
      setStep(3);
    } catch (e) {
      // Keep the bag and show the real error: never pretend an unsaved order worked.
      setOrderError(tr(e instanceof Error ? e.message : "We could not place your order. Please try again."));
    } finally {
      setPlacing(false);
    }
  };

  const submitContact = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const r = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(contact) });
      const d = await r.json();
      setContactMsg(tr(d.message || d.error));
      if (r.ok) setContact({ name: "", phone: "", message: "" });
    } catch { setContactMsg(t("Could not send your message. Please call or message us on Telegram.")); }
  };
  const submitNews = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const r = await fetch("/api/newsletter", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: newsEmail }) });
      const d = await r.json();
      setNewsMsg(tr(d.message || d.error));
      if (r.ok) setNewsEmail("");
    } catch { setNewsMsg(t("Could not subscribe right now. Please try again later.")); }
  };

  const best = PRODUCTS.filter((p) => p.isBestSeller);
  const DESIGNS = PRODUCTS.filter((p) => !p.netelaOf).length;
  const prices = PRODUCTS.map((p) => p.price);
  const discount = (p: ProductType) => (p.oldPrice ? Math.round(((p.oldPrice - p.price) / p.oldPrice) * 100) : 0);

  return (
    <div className="min-h-screen overflow-x-clip">
      {/* TOP BAR */}
      <div className="bg-[#b30c55] text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2 text-[12.5px] sm:px-6">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <span className="flex items-center gap-1.5"><span>📍</span> {t("Addis Ababa, Ethiopia")}</span>
            <a href={`tel:${SITE.phone.replace(/\s/g, "")}`} className="hidden items-center gap-1.5 hover:underline sm:flex"><span>📞</span> {SITE.phone}</a>
            <a href={`mailto:${SITE.email}`} className="hidden items-center gap-1.5 hover:underline md:flex"><span>✉️</span> {SITE.email}</a>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex overflow-hidden rounded-full bg-white/20 text-[12px] font-bold" role="group" aria-label="Language">
              <button onClick={() => setLang("en")} aria-pressed={lang === "en"} className={`px-3 py-1 ${lang === "en" ? "bg-white text-[#b30c55]" : ""}`}>EN</button>
              <button onClick={() => setLang("am")} aria-pressed={lang === "am"} className={`px-3 py-1 ${lang === "am" ? "bg-white text-[#b30c55]" : ""}`}>አማ</button>
            </div>
            <div className="flex items-center gap-2.5 text-[15px]">
              <a aria-label="Facebook" href="#" className="hover:opacity-80">ⓕ</a>
              <a aria-label="Instagram" href="#" className="hover:opacity-80">📸</a>
              <a aria-label="Telegram" href={`https://t.me/${SITE.telegram}`} className="hover:opacity-80">✈️</a>
              <a aria-label="TikTok" href="#" className="hover:opacity-80">♪</a>
              <a aria-label="YouTube" href="#" className="hover:opacity-80">▶️</a>
            </div>
          </div>
        </div>
      </div>

      {/* NAV */}
      <header className="sticky top-0 z-40 border-b border-pink-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <a href="#home" className="flex shrink-0 items-center" aria-label="Mihret Fashion home">
            <img src="/logo.svg" alt="Mihret Fashion — Premium Chiffon Dresses in Ethiopia" className="h-12 w-auto sm:h-14 lg:h-16" />
          </a>
          <nav className="hidden items-center gap-1 text-[14.5px] font-semibold text-[#4a0626] lg:flex">
            <a href="#home" className="rounded-full bg-[#c40e5c] px-4 py-2 text-white">{t("Home")}</a>
            <a href="#shop" className="rounded-full px-4 py-2 hover:bg-pink-50">{t("Shop ▾")}</a>
            <a href="#about" className="rounded-full px-4 py-2 hover:bg-pink-50">{t("About Us")}</a>
            <a href="#collections" className="rounded-full px-4 py-2 hover:bg-pink-50">{t("Collections")}</a>
            <a href="#gallery" className="rounded-full px-4 py-2 hover:bg-pink-50">{t("Gallery")}</a>
            <a href="#contact" className="rounded-full px-4 py-2 hover:bg-pink-50">{t("Contact")}</a>
          </nav>
          <div className="flex items-center gap-2">
            <div className="hidden items-center overflow-hidden rounded-full border border-pink-200 bg-[#fff8f6] md:flex">
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("Search dresses...")} className="w-40 bg-transparent px-4 py-2 text-sm outline-none placeholder:text-gray-400 lg:w-48" />
              <a href="#shop" className="grid h-9 w-10 place-items-center text-[#7a0a3d]">⌕</a>
            </div>
            <button onClick={() => setSearchOpen(true)} className="grid h-10 w-10 place-items-center rounded-full border border-pink-200 text-lg md:hidden" aria-label="Search">⌕</button>
            <button onClick={() => setToast(wishlist.length ? (lang === "am" ? `${wishlist.length} ተቀምጠዋል ♥` : `${wishlist.length} saved in wishlist ♥`) : t("Tap ♥ on any dress to save it"))} className="relative grid h-10 w-10 place-items-center rounded-full border border-pink-200 text-lg" aria-label="Wishlist">♡{wishlist.length > 0 && <span className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-[#c40e5c] text-[10px] font-bold text-white">{wishlist.length}</span>}</button>
            <button onClick={() => setCartOpen(true)} className="relative grid h-10 w-10 place-items-center rounded-full bg-[#4a0626] text-lg text-white" aria-label="Cart">🛒{cartCount > 0 && <span className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-[#f2559b] text-[10px] font-bold text-white">{cartCount}</span>}</button>
            <button onClick={() => setMobileMenu(!mobileMenu)} className="grid h-10 w-10 place-items-center rounded-full border border-pink-200 text-xl lg:hidden" aria-label="Menu">☰</button>
          </div>
        </div>
        {mobileMenu && (
          <div className="border-t border-pink-100 bg-white px-6 py-4 lg:hidden">
            <div className="grid gap-1 font-semibold text-[#4a0626]">
              {[["Home", "#home"], ["Shop", "#shop"], ["About Us", "#about"], ["Collections", "#collections"], ["Gallery", "#gallery"], ["Contact", "#contact"]].map(([l, h]) => (
                <a key={l} href={h} onClick={() => setMobileMenu(false)} className="rounded-xl px-3 py-2.5 hover:bg-pink-50">{t(l)}</a>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* HERO */}
      <section id="home" className="hero-wave relative overflow-hidden">
        <div className="tibeb-pattern pointer-events-none absolute inset-x-0 top-0 h-2 opacity-60" />
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 pb-24 pt-10 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:pb-28 lg:pt-14">
          <div>
            <div className="mb-4 flex items-center gap-3 text-[12px] font-bold uppercase tracking-[0.3em] text-[#7a0a3d]">
              <span className="h-px w-10 bg-[#f2559b]" /> {t("Elegance • Tradition • Style")} <span className="h-px w-10 bg-[#f2559b]" />
            </div>
            <h1 className="font-serif-d text-[44px] font-black leading-[1.02] text-[#7a0a3d] sm:text-6xl lg:text-[76px]">
              {lang === "am" ? "ምህረት ፋሽን" : "Mihret Fashion"}
            </h1>
            <p className="font-serif-d mt-3 text-[22px] font-semibold italic text-[#a50c4f] sm:text-[28px]">{t("Premium Chiffon Dresses in Ethiopia")}</p>
            <p className="mt-4 max-w-md text-[16px] leading-relaxed text-[#7a0a3d]/80">
              {t("Discover the beauty of Ethiopian tradition with modern fashion. Hand-finished tibeb, breathable chiffon, sizes S–XL.")}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#shop" className="group flex items-center gap-2 rounded-full bg-[#c40e5c] px-7 py-3.5 text-[15px] font-bold text-white shadow-[0_14px_30px_rgba(196,14,92,.4)] transition hover:bg-[#a50c4f]">
                {t("🛍 Shop Now")} <span className="transition group-hover:translate-x-1">→</span>
              </a>
              <a href="#collections" className="flex items-center gap-2 rounded-full border-2 border-[#7a0a3d]/70 bg-white/60 px-7 py-3.5 text-[15px] font-bold text-[#7a0a3d] backdrop-blur transition hover:bg-white">
                {t("Explore Collection")} <span>↗</span>
              </a>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3">
              {SITE.stats.customers && <div><div className="font-serif-d text-2xl font-extrabold text-[#7a0a3d]">{SITE.stats.customers}</div><div className="text-xs font-semibold uppercase tracking-wider text-[#7a0a3d]/60">{t("Happy customers")}</div></div>}
              <div><div className="font-serif-d text-2xl font-extrabold text-[#7a0a3d]">{DESIGNS}</div><div className="text-xs font-semibold uppercase tracking-wider text-[#7a0a3d]/60">{t("Netela designs")}</div></div>
              <div className="flex items-center gap-2"><span className="text-2xl">🇪🇹</span><div className="text-xs font-bold leading-tight text-[#7a0a3d]/70">{t("Made in")}<br />{t("Ethiopia")}</div></div>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-[520px]">
            <div className="chiffon-silk absolute -inset-6 rounded-[3rem] opacity-90 blur-[1px]" />
            <div className="absolute -left-4 top-8 hidden rotate-[-8deg] rounded-2xl bg-white/90 px-4 py-2 text-xs font-bold text-[#7a0a3d] shadow-xl backdrop-blur sm:block">{t("✨ 100% Premium Chiffon")}</div>
            <div className="absolute -right-2 bottom-16 hidden rotate-[6deg] rounded-2xl bg-[#4a0626] px-4 py-2 text-xs font-bold text-white shadow-xl sm:block">{t("From 4,000 ETB 🇪🇹")}</div>
            <img src="/images/dresses/teal-tropical.jpg" alt="Entoto teal tropical chiffon dress" fetchPriority="high" decoding="async" className="animate-floaty relative h-[420px] w-full rounded-[2.5rem] border-8 border-white/80 object-cover object-top shadow-2xl sm:h-[540px]" />
            <div className="absolute -bottom-5 left-6 right-6 flex items-center justify-between rounded-2xl bg-white/95 px-5 py-3 shadow-xl backdrop-blur">
              <div><div className="text-sm font-extrabold text-[#7a0a3d]">{nm(PRODUCTS[0])}</div><div className="text-xs text-gray-500">{t("Customer favourites")}</div></div>
              <div className="text-right"><div className="font-serif-d text-xl font-extrabold text-[#c40e5c]">{money(PRODUCTS[0].price)}</div><button onClick={() => addToCart(1)} className="rounded-full bg-[#c40e5c] px-4 py-1 text-xs font-bold text-white">{t("+ Add")}</button></div>
            </div>
          </div>
        </div>
        <svg viewBox="0 0 1440 70" className="absolute bottom-0 w-full text-[#fff8f6]" preserveAspectRatio="none"><path d="M0,40 C360,80 1080,0 1440,40 L1440,70 L0,70 Z" fill="currentColor" /></svg>
      </section>

      {/* TRUST BAR */}
      <div className="mx-auto -mt-2 max-w-7xl px-4 sm:px-6">
        <div className="card-shadow grid grid-cols-2 gap-4 rounded-3xl border border-pink-100 bg-white px-6 py-5 lg:grid-cols-4">
          {[
            ["◈", "Premium Quality", "Only the best fabrics"],
            ["♛", "Modern & Traditional", "Timeless style"],
            ["🚚", "Fast Delivery", "Across Ethiopia"],
            ["🎧", "Help on Telegram", "Ask us anything"],
          ].map(([i, h, s]) => (
            <div key={h} className="flex items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-pink-50 text-xl text-[#c40e5c]">{i}</span>
              <div><div className="text-[14px] font-extrabold text-[#4a0626]">{t(h)}</div><div className="text-xs text-gray-500">{t(s)}</div></div>
            </div>
          ))}
        </div>
      </div>

      {/* MARQUEE */}
      <div className="mt-8 overflow-hidden bg-[#4a0626] py-3 text-white">
        <div className="animate-marquee flex w-max gap-10 whitespace-nowrap text-[13px] font-bold uppercase tracking-[0.18em]">
          {[0, 1].map((k) => (
            <div key={k} className="flex gap-10">
              <span>{t("✦ Delivery across Ethiopia")}</span><span className="text-[#ff9a3c]">{t("✦ Telebirr & CBE Birr accepted")}</span><span>{t("✦ New Timket Collection 2018 EC")}</span><span className="text-[#ff9a3c]">{t("✦ Cash on delivery available")}</span><span>{t("✦ Handwoven tibeb")}</span>
            </div>
          ))}
        </div>
      </div>

      {/* COLLECTIONS */}
      <section id="collections" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <SectionHead kicker={t("Curated for you")} title={t("Our Collections")} sub={t("Four signature worlds — from church-morning whites to runway pinks.")} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { t: "Traditional Dresses", img: "/images/dress-red.jpg", c: "Traditional Netela", d: "Axum & Lalibela tibeb" },
            { t: "Modern Dresses", img: "/images/dresses/teal-tropical.jpg", c: "Modern Chiffon", d: "Tropical & floral" },
            { t: "Chiffon Fabrics", img: "/images/dresses/teal-floral.jpg", c: "Festival Netela", d: "Featherlight chiffon" },
            { t: "Special Designs", img: "/images/dresses/sky-blue.jpg", c: "Premium Chiffon", d: "Sky blue & palm" },
          ].map((c) => (
            <button key={c.t} onClick={() => { setCat(c.c); document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" }); }} className="group relative h-72 overflow-hidden rounded-3xl text-left shadow-lg">
              <img src={c.img} alt={c.t} className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-110 group-active:scale-105" loading="lazy" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#7a0a3d]/85 via-[#c40e5c]/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5">
                <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-orange-200">{t(c.d)}</div>
                <div className="font-serif-d text-[22px] font-bold leading-tight text-white">{t(c.t)}</div>
                <div className="mt-3 grid h-10 w-10 place-items-center rounded-full border border-white/70 text-white transition group-hover:bg-white group-hover:text-[#c40e5c]">→</div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* SHOP */}
      <section id="shop" className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHead kicker={lang === "am" ? `${DESIGNS} ዲዛይኖች • ${Math.min(...prices).toLocaleString()} – ${Math.max(...prices).toLocaleString()} ብር` : `${DESIGNS} designs • ${Math.min(...prices).toLocaleString()} – ${Math.max(...prices).toLocaleString()} ETB`} title={t("Shop Our Netela Collection")} sub={t("Filter by color, category and price. Choose a dress alone or with its matching netela.")} />
          {/* Filters */}
          <div className="mb-6 flex flex-col gap-4 rounded-3xl border border-pink-100 bg-[#fff8f6] p-4 sm:p-5">
            <div className="no-scrollbar flex gap-2 overflow-x-auto">
              {CATEGORIES.map((c) => (
                <button key={c} onClick={() => setCat(c)} className={`whitespace-nowrap rounded-full px-4 py-2 text-[13px] font-bold transition ${cat === c ? "bg-[#c40e5c] text-white shadow-lg" : "bg-white text-[#7a0a3d] ring-1 ring-pink-200 hover:ring-[#c40e5c]"}`}>{t(c)}</button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <button onClick={() => setColor("all")} className={`rounded-full px-3 py-1.5 text-xs font-bold ${color === "all" ? "bg-[#4a0626] text-white" : "bg-white ring-1 ring-pink-200"}`}>{t("All colors")}</button>
                {COLORS.map((c) => (
                  <button key={c.id} onClick={() => setColor(color === c.id ? "all" : c.id)} title={c.label} className={`flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-bold ring-1 transition ${color === c.id ? "bg-[#4a0626] text-white ring-[#4a0626]" : "bg-white ring-pink-200"}`}>
                    <span className="h-4 w-4 rounded-full border border-black/20" style={{ background: c.hex }} />{t(c.label)}
                  </button>
                ))}
              </div>
              <div className="ml-auto flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2 text-xs font-bold text-[#7a0a3d]">{t("Max")} <span className="rounded-full bg-[#c40e5c] px-2 py-0.5 text-white">{maxPrice.toLocaleString()} {lang === "am" ? "ብር" : "ETB"}</span>
                  <input type="range" min={4000} max={7000} step={100} value={maxPrice} onChange={(e) => setMaxPrice(Number(e.target.value))} className="w-28 accent-[#c40e5c]" />
                </label>
                <select value={sort} onChange={(e) => setSort(e.target.value)} className="rounded-full border border-pink-200 bg-white px-3 py-2 text-xs font-bold text-[#7a0a3d] outline-none">
                  <option value="featured">{t("Featured")}</option><option value="low">{t("Price: Low → High")}</option><option value="high">{t("Price: High → Low")}</option><option value="rating">{t("Top Rated")}</option><option value="new">{t("Newest")}</option>
                </select>
              </div>
            </div>
            <div className="flex items-center justify-between text-xs font-semibold text-[#7a0a3d]/70">
              <span>{lang === "am" ? <>ከ{DESIGNS} ቀሚሶች <b className="text-[#c40e5c]">{filtered.length}</b> ይታያሉ {query && <>“{query}”</>}</> : <>Showing <b className="text-[#c40e5c]">{filtered.length}</b> of {DESIGNS} dresses {query && <>for “{query}”</>}</>}</span>
              {(cat !== "All Netela" || color !== "all" || query) && <button onClick={() => { setCat("All Netela"); setColor("all"); setQuery(""); setMaxPrice(7000); }} className="text-[#c40e5c] underline">{t("Clear filters ✕")}</button>}
            </div>
          </div>

          {/* Grid */}
          {filtered.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-pink-300 bg-pink-50/50 py-16 text-center">
              <div className="text-4xl">👗</div><div className="mt-2 font-serif-d text-xl font-bold text-[#7a0a3d]">{t("No dresses match your filters")}</div>
              <button onClick={() => { setCat("All Netela"); setColor("all"); setQuery(""); setMaxPrice(7000); }} className="mt-3 rounded-full bg-[#c40e5c] px-5 py-2 text-sm font-bold text-white">{t("Show all")}</button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
              {filtered.map((p) => (
                <div key={p.id} className="group overflow-hidden rounded-3xl border border-pink-100 bg-white shadow-[0_10px_30px_rgba(196,14,92,.08)] transition hover:-translate-y-1 hover:shadow-[0_20px_50px_rgba(196,14,92,.18)]">
                  <div className="relative aspect-[3/4] overflow-hidden bg-pink-50">
                    <img src={p.image} alt={p.name} loading="lazy" className="h-full w-full object-cover object-top transition-transform duration-300 active:scale-105 sm:group-hover:scale-108" />
                    <div className="absolute left-2.5 top-2.5 flex flex-col gap-1.5">
                      {p.stock === 0 ? <span className="rounded-full bg-gray-800 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white">{t("Sold out")}</span>
                        : p.isBestSeller ? <span className="rounded-full bg-[#c40e5c] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white">{t("Best Seller")}</span>
                        : p.isNew ? <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#c40e5c]">{t("New")}</span> : null}
                    </div>
                    <button onClick={() => toggleWish(p.id)} aria-label="wishlist" className={`absolute right-2.5 top-2.5 grid h-9 w-9 place-items-center rounded-full shadow transition ${wishlist.includes(p.id) ? "bg-[#c40e5c] text-white" : "bg-white/90 text-[#7a0a3d] hover:bg-white"}`}>{wishlist.includes(p.id) ? "♥" : "♡"}</button>
                    <button onClick={() => { setQuick(p); setQuickSize("M"); setQuickQty(1); setWithNetela(false); }} className="absolute inset-x-3 bottom-3 rounded-full bg-[#4a0626]/90 py-2 text-xs font-bold text-white opacity-100 backdrop-blur transition sm:opacity-0 sm:group-hover:opacity-100">{t("👁 Quick View")}</button>
                  </div>
                  <div className="p-3.5 sm:p-4">
                    <div className="flex items-center justify-between">
                      <span className="rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider" style={{ background: "#fff0f5", color: "#c40e5c", border: "1px solid #ffd0e0" }}>{t(p.category)}</span>
                      <span className="hidden items-center gap-1 text-[10px] font-bold uppercase text-gray-500 sm:flex"><span className="h-3 w-3 rounded-full border border-black/20" style={{ background: COLORS.find((c) => c.id === p.color)?.hex }} />{t(p.color)}</span>
                    </div>
                    <h3 className="mt-2 line-clamp-1 font-serif-d text-[15px] font-bold text-[#4a0626] sm:text-[16px]">{nm(p)}</h3>
                    <div className="text-[11px] font-semibold text-[#c40e5c]/80">{p.amharic} • {t(p.tibeb)}</div>
                    {PRODUCTS.some((x) => x.netelaOf === p.id) && <div className="mt-0.5 text-[11px] font-semibold text-gray-500">{t("Netela set also available")}</div>}
                    {SITE.showReviews && !!p.reviews && <div className="mt-1.5 flex items-center gap-1.5"><Stars v={p.rating ?? 0} /><span className="text-[11px] text-gray-500">({p.reviews})</span></div>}
                    <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                      <div><span className="font-serif-d text-[17px] font-extrabold text-[#c40e5c] sm:text-lg">{money(p.price)}</span>{p.oldPrice && <div className="text-[11px] text-gray-400 line-through">{money(p.oldPrice)}</div>}</div>
                      <button onClick={() => addToCart(p.id)} className="min-h-11 w-full rounded-full bg-[#4a0626] px-4 py-2.5 text-sm font-bold sm:w-auto text-white transition hover:bg-[#c40e5c]">{t("+ Add")}</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Delivery strip */}
          <div className="mt-8 grid gap-3 rounded-3xl bg-gradient-to-r from-[#4a0626] via-[#a50c4f] to-[#f2559b] p-[1.5px] sm:grid-cols-3">
            {[
              [lang === "am" ? `🚚 አዲስ አበባ ማድረስ ${SITE.delivery.addis} ብር` : `🚚 Addis delivery ${SITE.delivery.addis} ETB`, SITE.deliveryNoteAddis],
              [lang === "am" ? `📦 ሌሎች ከተሞች ${SITE.delivery.other} ብር` : `📦 Other cities ${SITE.delivery.other} ETB`, SITE.deliveryNoteOther],
              [`💵 ${PAYMENTS.map((x) => t(x.id)).join(" • ")}`, SITE.exchange ? `↩️ ${SITE.exchange}` : ""],
            ].map(([h, s]) => (
              <div key={h} className="rounded-3xl bg-white px-5 py-4 text-center"><div className="text-sm font-extrabold text-[#4a0626]">{h}</div>{s && <div className="text-xs text-gray-500">{s}</div>}</div>
            ))}
          </div>
        </div>
      </section>

      {/* PROMO */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="relative overflow-hidden rounded-[2rem] bg-[#4a0626] text-white">
          <div className="chiffon-silk absolute inset-0 opacity-25" />
          <div className="relative grid items-center gap-8 p-8 sm:p-12 lg:grid-cols-2">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.2em]">{t("✦ Bridal Collection ✦")}</div>
              <h3 className="font-serif-d mt-4 text-3xl font-black leading-tight sm:text-5xl">{t("Bridal Netela Whites")}</h3>
              <p className="mt-3 max-w-md text-white/80">{t("Pure white chiffon with gold tibeb for Timket, weddings & church ceremonies.")}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button onClick={() => { setCat("Bridal Netela"); document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" }); }} className="rounded-full bg-white px-7 py-3 text-sm font-extrabold text-[#7a0a3d]">{t("Shop Bridal 🤍")}</button>
                <a href={`https://t.me/${SITE.telegram}`} className="rounded-full border border-white/40 px-7 py-3 text-sm font-bold">{t("Order on Telegram ✈️")}</a>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {PRODUCTS.filter((p) => p.color === "white" && !p.netelaOf).slice(0, 2).concat(PRODUCTS.filter((p) => p.color === "red" && !p.netelaOf).slice(0, 2)).map((p) => (
                <button key={p.id} onClick={() => { setQuick(p); setQuickSize("M"); setQuickQty(1); setWithNetela(false); }} className="group overflow-hidden rounded-2xl bg-white/10 backdrop-blur">
                  <img src={p.image} alt={p.name} className="h-44 w-full object-cover object-top transition-transform duration-300 group-hover:scale-105 group-active:scale-105 sm:h-52" loading="lazy" />
                  <div className="p-3 text-left"><div className="truncate text-xs font-bold">{nm(p)}</div><div className="text-sm font-extrabold text-pink-200">{money(p.price)}</div></div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* BEST SELLERS */}
      <section className="bg-[#fff1ec] py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div><div className="text-[11px] font-bold uppercase tracking-[0.25em] text-[#c40e5c]">{t("Most loved ♥")}</div><h2 className="font-serif-d text-3xl font-extrabold text-[#7a0a3d] sm:text-4xl">{t("Best Sellers")}</h2></div>
            <button onClick={() => { setSort("rating"); document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" }); }} className="rounded-full border-2 border-[#7a0a3d] px-5 py-2 text-sm font-bold text-[#7a0a3d]">{t("View all →")}</button>
          </div>
          <div className="no-scrollbar flex gap-4 overflow-x-auto pb-2">
            {best.map((p) => (
              <div key={p.id} className="w-[240px] shrink-0 overflow-hidden rounded-3xl border border-pink-100 bg-white shadow sm:w-[260px]">
                <div className="relative h-64 overflow-hidden"><img src={p.image} alt={p.name} className="h-full w-full object-cover object-top" loading="lazy" /><span className="absolute left-3 top-3 rounded-full bg-[#f2559b] px-3 py-1 text-[10px] font-extrabold uppercase text-white">{t("★ Best")}</span></div>
                <div className="p-4"><div className="truncate font-serif-d font-bold text-[#4a0626]">{nm(p)}</div><div className="mt-1 flex items-center justify-between"><span className="font-extrabold text-[#c40e5c]">{money(p.price)}</span><button onClick={() => addToCart(p.id)} className="rounded-full bg-[#c40e5c] px-4 py-1.5 text-xs font-bold text-white">{t("Add +")}</button></div></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* WHY */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div className="relative">
            <img src="/images/dresses/teal-floral.jpg" alt="Emerald floral chiffon" className="h-[460px] w-full rounded-[2rem] object-cover object-top shadow-2xl" />
            <div className="absolute -bottom-6 -right-2 rounded-3xl bg-white p-5 shadow-2xl sm:right-8">
              <div className="font-serif-d text-3xl font-black text-[#c40e5c]">♥</div><div className="text-xs font-bold text-gray-500">{t("Customer favourites")}</div>
            </div>
            <div className="absolute -left-2 top-6 rounded-2xl bg-[#4a0626] px-4 py-2 text-xs font-bold text-white shadow-xl sm:left-6">{t("🧵 Handwoven tibeb")}</div>
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.25em] text-[#c40e5c]">{t("Why Mihret")}</div>
            <h2 className="font-serif-d mt-2 text-3xl font-extrabold leading-tight text-[#7a0a3d] sm:text-[40px]">{lang === "am" ? <>ደፋር፣ ዘመናዊ ሺፎን።<br /><span className="italic text-[#c40e5c]">በኢትዮጵያዊ መንፈስ የተሰራ።</span></> : <>Bold, modern chiffon.<br />Rooted in <span className="italic text-[#c40e5c]">Ethiopian soul.</span></>}</h2>
            <p className="mt-4 text-[15px] leading-relaxed text-[#7a0a3d]/75">{t("Premium chiffon kemis finished with tibeb detail, matched with netela — so you shine at church, weddings, graduations and coffee ceremonies.")}</p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              {[["🇪🇹", "Authentic tibeb", "Tibeb detail"], ["🪶", "Featherlight chiffon", "Light, breathable chiffon"], ["📏", "Sizes S–XL + custom", "Ask about custom sizes"], ["💬", "Easy to reach", "Telegram & phone"]].map(([i, h, s]) => (
                <div key={h} className="rounded-2xl border border-pink-100 bg-white p-4"><div className="text-xl">{i}</div><div className="mt-1 text-sm font-extrabold text-[#4a0626]">{t(h)}</div><div className="text-xs text-gray-500">{t(s)}</div></div>
              ))}
            </div>
            <div className="mt-6 flex flex-wrap justify-center gap-2 text-center [&>div]:min-w-[90px] [&>div]:flex-1">
              {[[SITE.stats.customers, "Customers"], [String(DESIGNS), "Designs"], [SITE.stats.cities, "Cities served"]].filter(([n]) => n).map(([n, l]) => (
                <div key={l} className="rounded-2xl bg-[#4a0626] py-3 text-white"><div className="font-serif-d text-lg font-black">{n}</div><div className="text-[10px] uppercase tracking-wider opacity-70">{t(l)}</div></div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* TESTIMONIALS (hidden unless NEXT_PUBLIC_SHOW_REVIEWS=1; replace the sample text with real reviews first) */}
      {SITE.showReviews && <section className="bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHead kicker="Reviews" title="Loved across Ethiopia" sub="Real messages from our Telegram & shop customers." />
          <div className="grid gap-4 md:grid-cols-3">
            {[
              ["Hanna G.", "Addis Ababa • Bole", "My Timket white netela arrived same day! The chiffon is so light and the gold tibeb glows in photos. Telebirr payment took 1 minute.", "Timket Angel White", 5],
              ["Meron T.", "Hawassa", "Ordered the Sheba pink bridal for my wedding. The sash, the veil, everything perfect. My photographer asked where it was from!", "Sheba Pink Royal", 5],
              ["Tigist A.", "Gondar", "Brown coffee-ceremony kemis is my third order. Sizes are true, delivery to Gondar took 3 days with COD. አመሰግናለሁ Mihret!", "Gondar Coffee Brown", 5],
            ].map(([n, c, t, p, s]) => (
              <div key={n as string} className="rounded-3xl border border-pink-100 bg-[#fff8f6] p-6">
                <Stars v={s as number} />
                <p className="mt-3 text-[14px] leading-relaxed text-[#4a0626]/85">“{t}”</p>
                <div className="mt-4 flex items-center gap-3">
                  <div className="grid h-11 w-11 place-items-center rounded-full bg-gradient-to-br from-[#c40e5c] to-[#f2559b] font-serif-d text-lg font-bold text-white">{(n as string)[0]}</div>
                  <div><div className="text-sm font-extrabold text-[#4a0626]">{n}</div><div className="text-xs text-gray-500">{c} • bought {p}</div></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>}

      {/* GALLERY */}
      <section id="gallery" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <SectionHead kicker="#MihretStyle" title={t("Gallery")} sub={t("Tag @mihretfashion on Instagram & TikTok to get featured.")} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            "/images/dresses/teal-tropical.jpg",
            "/images/dresses/teal-floral.jpg",
            "/images/dresses/sky-blue.jpg",
            "/images/dresses/green-floral.jpg",
            "/images/dresses/navy-palm.jpg",
            "/images/dress-red.jpg",
          ].map((src, i) => (
            <div key={i} className={`group relative overflow-hidden rounded-2xl ${i === 0 ? "col-span-2 row-span-2 h-72 sm:h-[380px]" : "h-36 sm:h-[184px]"}`}>
              <img src={src} alt={`Gallery ${i + 1}`} className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-110 group-active:scale-105" loading="lazy" />
              <div className="absolute inset-0 bg-[#c40e5c]/0 transition group-hover:bg-[#c40e5c]/30" />
            </div>
          ))}
        </div>
      </section>

      {/* PAYMENTS */}
      <section id="payments" className="bg-[#4a0626] py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-10 text-center">
            <div className="text-[11px] font-bold uppercase tracking-[0.25em] text-pink-200">{t("100% Ethiopian • Secure • Fast")}</div>
            <h2 className="font-serif-d mt-2 text-3xl font-extrabold sm:text-4xl">{t("Pay your way — Telebirr, CBE, Chapa")}</h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-white/70">{t("No international cards needed. Pay with the wallets you already use every day, or cash when your dress arrives.")}</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PAYMENTS.map((p) => (
              <div key={p.id} className="rounded-3xl bg-white p-5 text-[#4a0626]">
                <div className="flex items-center gap-3">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl text-xl font-black text-white" style={{ background: p.color }}>{p.icon}</span>
                  <div><div className="font-extrabold">{t(p.id)}</div><div className="text-xs text-gray-500">{t(p.tagline)}</div></div>
                </div>
                <div className="mt-3 rounded-2xl px-3 py-2 font-mono text-sm font-bold" style={{ background: p.bg, color: p.color }}>{t(p.account)}</div>
                <p className="mt-2 text-xs leading-relaxed text-gray-600">{t(p.how)}</p>
              </div>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-center">
            <button onClick={() => { setCheckoutOpen(true); setStep(1); setOrderResult(null); }} className="rounded-full bg-[#f2559b] px-8 py-3 text-sm font-extrabold text-white shadow-xl hover:brightness-110">{t("Checkout now →")}</button>
            <span className="text-xs text-white/60">{t("🔒 Orders saved securely • We confirm by phone call")}</span>
          </div>
        </div>
      </section>

      {/* ABOUT */}
      <section id="about" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="overflow-hidden rounded-[2rem] border border-pink-100 bg-white">
          <div className="grid lg:grid-cols-2">
            <div className="chiffon-silk relative min-h-[280px] p-8 text-white sm:p-12">
              <div className="absolute inset-0 bg-gradient-to-r from-[#7a0a3d]/70 to-transparent" />
              <div className="relative">
                <div className="text-xs font-bold uppercase tracking-[0.25em]">{t("Our story")}</div>
                <h3 className="font-serif-d mt-2 text-3xl font-black sm:text-4xl">{t("Chiffon dresses and netela, made for Ethiopian celebrations.")}</h3>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-white/90">{t("Chiffon kemis and netela for church, weddings and holidays. Ask us about sizes or custom tibeb — we are happy to help.")} <span className="font-bold">ሰላም, እንኳን ደህና መጡ!</span></p>
              </div>
            </div>
            <div className="p-8 sm:p-10">
              <div className="grid gap-4 text-sm">
                {[["📍 Visit us", `${SITE.address} — ${SITE.hours}`], ["📞 Call / Telegram", `${SITE.phone} • @${SITE.telegram} — ${t("Amharic & English")}`], ["🚚 Delivery", `${lang === "am" ? `አዲስ አበባ ${SITE.delivery.addis} ብር • ሌሎች ከተሞች ${SITE.delivery.other} ብር` : `Addis ${SITE.delivery.addis} ETB • Other cities ${SITE.delivery.other} ETB`}${SITE.exchange ? ` • ${SITE.exchange}` : ""}`]].map(([h, s]) => (
                  <div key={h} className="rounded-2xl bg-[#fff8f6] p-4"><div className="font-extrabold text-[#7a0a3d]">{t(h)}</div><div className="mt-1 text-[#7a0a3d]/70">{s}</div></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CONTACT */}
      <section id="contact" className="bg-white py-16">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-2">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.25em] text-[#c40e5c]">{t("Get in touch")}</div>
            <h2 className="font-serif-d mt-2 text-3xl font-extrabold text-[#7a0a3d] sm:text-4xl">{t("Visit, call or send a message")}</h2>
            <div className="mt-6 space-y-3">
              {[["📍", SITE.address], ["📞", SITE.phone], ["✉️", SITE.email], ["🕘", SITE.hours]].map(([i, t]) => (
                <div key={t} className="flex items-center gap-3 rounded-2xl border border-pink-100 bg-[#fff8f6] px-4 py-3 text-sm font-semibold text-[#4a0626]"><span className="text-lg">{i}</span>{t}</div>
              ))}
            </div>
            <div className="mt-4 overflow-hidden rounded-3xl border border-pink-100">
              <div className="tibeb-pattern grid h-44 place-items-center bg-[#ffe9f0]">
                <div className="rounded-2xl bg-white px-5 py-3 text-center shadow-xl"><div className="text-2xl">📍</div><div className="text-sm font-extrabold text-[#7a0a3d]">Mihret Fashion</div><div className="text-xs text-gray-500">{SITE.address}</div></div>
              </div>
            </div>
          </div>
          <form onSubmit={submitContact} className="rounded-[2rem] bg-[#4a0626] p-7 text-white sm:p-9">
            <h3 className="font-serif-d text-2xl font-bold">{t("Send us a message 💌")}</h3>
            <p className="mt-1 text-sm text-white/70">{t("Ask about sizes, custom tibeb or wholesale. We will get back to you.")}</p>
            <input value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} placeholder={t("Your name *")} required className="mt-5 w-full rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-sm outline-none placeholder:text-white/50 focus:border-orange-300" />
            <input value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} placeholder={t("Phone e.g. 0911 123 456 *")} required className="mt-3 w-full rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-sm outline-none placeholder:text-white/50 focus:border-orange-300" />
            <textarea value={contact.message} onChange={(e) => setContact({ ...contact, message: e.target.value })} placeholder={t("Which dress? Size? Delivery city? *")} required rows={4} className="mt-3 w-full rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-sm outline-none placeholder:text-white/50 focus:border-orange-300" />
            <button className="mt-4 w-full rounded-full bg-[#f2559b] py-3.5 text-sm font-extrabold hover:brightness-110">{t("Send Message ✈️")}</button>
            {contactMsg && <div className="mt-3 rounded-2xl bg-white/15 px-4 py-2.5 text-sm font-semibold">{contactMsg}</div>}
          </form>
        </div>
      </section>

      {/* NEWSLETTER + FOOTER */}
      <section className="mx-auto max-w-7xl px-4 pb-6 sm:px-6">
        <div className="flex flex-col items-center gap-4 rounded-[2rem] bg-gradient-to-r from-[#c40e5c] to-[#f2559b] px-6 py-10 text-center text-white">
          <h3 className="font-serif-d text-2xl font-extrabold sm:text-3xl">{t("Get news of new netela designs 🎁")}</h3>
          <p className="max-w-md text-sm text-white/85">{t("New colors, Timket drops & sales — straight to your inbox.")}</p>
          <form onSubmit={submitNews} className="flex w-full max-w-md gap-2 rounded-full bg-white p-1.5">
            <input value={newsEmail} onChange={(e) => setNewsEmail(e.target.value)} placeholder={t("Your email address")} type="email" required className="w-full bg-transparent px-4 text-sm text-gray-800 outline-none" />
            <button className="shrink-0 rounded-full bg-[#4a0626] px-6 py-2.5 text-sm font-bold text-white">{t("Join")}</button>
          </form>
          {newsMsg && <div className="rounded-full bg-white/20 px-5 py-1.5 text-sm font-semibold">{newsMsg}</div>}
        </div>
      </section>

      <footer className="bg-[#2a0318] pb-8 pt-12 text-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 md:grid-cols-4">
          <div>
            <div className="inline-flex rounded-2xl bg-white p-2"><img src="/logo.svg" alt="Mihret Fashion" className="h-16 w-auto" /></div>
            <p className="mt-3 text-[13px] leading-relaxed opacity-70">{t("Premium chiffon kemis & netela. Bold modern cuts, authentic tibeb, delivered across Ethiopia.")}</p>
            <div className="mt-3 flex gap-2">{["T", "C", "₵", "A", "E", "◉"].map((x, i) => (<span key={i} className="grid h-8 w-8 place-items-center rounded-lg bg-white/10 text-xs font-black">{x}</span>))}</div>
          </div>
          <div><div className="text-sm font-extrabold uppercase tracking-wider text-pink-200">{t("Shop")}</div><div className="mt-3 grid gap-2 text-[13px] opacity-80">{CATEGORIES.slice(1).map((c) => (<button key={c} onClick={() => { setCat(c); document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" }); }} className="text-left hover:text-pink-200">{t(c)}</button>))}</div></div>
          <div><div className="text-sm font-extrabold uppercase tracking-wider text-pink-200">{t("Help")}</div><div className="mt-3 grid gap-2 text-[13px] opacity-80"><a href="#payments" className="hover:text-pink-200">{t("How to pay with Telebirr")}</a><a href="#payments" className="hover:text-pink-200">{t("Delivery & returns")}</a><a href="#about" className="hover:text-pink-200">{t("Size guide S–XL")}</a><a href="#contact" className="hover:text-pink-200">{t("Contact us")}</a></div></div>
          <div><div className="text-sm font-extrabold uppercase tracking-wider text-pink-200">{t("Contact")}</div><div className="mt-3 space-y-2 text-[13px] opacity-80"><div>📍 {SITE.address}</div><div>📞 {SITE.phone}</div><div>✉️ {SITE.email}</div><div>✈️ Telegram: @{SITE.telegram}</div></div></div>
        </div>
        <div className="mx-auto mt-8 flex max-w-7xl flex-wrap items-center justify-between gap-2 border-t border-white/10 px-4 pt-5 text-[12px] opacity-60 sm:px-6">
          <span>{t("© 2018 EC / 2026 Mihret Fashion. All rights reserved. 🇪🇹")}</span>
          <span>{t("Made with ♥ in Addis Ababa • Chiffon • Netela • Tibeb")}</span>
        </div>
      </footer>

      {/* SEARCH MODAL */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 p-4 backdrop-blur-sm" onClick={() => setSearchOpen(false)}>
          <div className="mx-auto mt-20 max-w-lg rounded-3xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2 rounded-full border border-pink-200 px-4 py-3"><span>⌕</span><input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("Search red netela, bridal, chiffon...")} className="w-full bg-transparent text-sm outline-none" /><button onClick={() => setSearchOpen(false)}>✕</button></div>
            <div className="mt-3 flex flex-wrap gap-2">{["red", "bridal", "white", "pink", "coffee", "festival"].map((t) => (<button key={t} onClick={() => { setQuery(t); setSearchOpen(false); document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" }); }} className="rounded-full bg-pink-50 px-3 py-1.5 text-xs font-bold text-[#c40e5c]">#{t}</button>))}</div>
          </div>
        </div>
      )}

      {/* QUICK VIEW */}
      {quick && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/55 p-4 backdrop-blur-sm" onClick={() => setQuick(null)}>
          <div className="grid w-full max-w-3xl overflow-hidden rounded-[1.8rem] bg-white md:grid-cols-2" onClick={(e) => e.stopPropagation()}>
            <div className="relative min-h-[320px] bg-pink-50"><img src={qi.image} alt={qi.name} className="absolute inset-0 h-full w-full object-cover object-top" />{discount(qi) > 0 && <span className="absolute left-4 top-4 rounded-full bg-[#c40e5c] px-3 py-1 text-xs font-extrabold text-white">-{discount(qi)}% OFF</span>}</div>
            <div className="p-6 sm:p-8">
              <div className="flex items-start justify-between gap-3"><span className="rounded-full bg-pink-50 px-3 py-1 text-[11px] font-extrabold uppercase text-[#c40e5c]">{t(quick.category)}</span><button onClick={() => setQuick(null)} className="grid h-9 w-9 place-items-center rounded-full bg-gray-100">✕</button></div>
              <h3 className="font-serif-d mt-3 text-2xl font-extrabold text-[#4a0626]">{nm(qi)}</h3>
              <div className="text-sm font-bold text-[#c40e5c]">{quick.amharic}</div>
              {SITE.showReviews && !!quick.reviews && (
                <div className="mt-2 flex items-center gap-2">
                  <Stars v={quick.rating ?? 0} />
                  <span className="text-xs text-gray-500">{quick.rating} • {quick.reviews} reviews • </span>
                </div>
              )}
              <div className="mt-1 text-xs text-gray-500">🧵 {t(quick.tibeb)}</div>
              <p className="mt-3 text-sm leading-relaxed text-gray-600">{qi.description}</p>
              {quickVariant && (
                <div className="mt-3 grid grid-cols-2 gap-2 text-left text-xs font-bold">
                  <button onClick={() => setWithNetela(false)} className={`rounded-2xl border-2 p-2.5 ${!withNetela ? "border-[#c40e5c] bg-pink-50 text-[#4a0626]" : "border-pink-100 text-gray-600"}`}>{t("Dress only")}<div className="font-serif-d text-sm text-[#c40e5c]">{money(quick!.price)}</div></button>
                  <button onClick={() => setWithNetela(true)} className={`rounded-2xl border-2 p-2.5 ${withNetela ? "border-[#c40e5c] bg-pink-50 text-[#4a0626]" : "border-pink-100 text-gray-600"}`}>{t("Dress + netela")}<div className="font-serif-d text-sm text-[#c40e5c]">{money(quickVariant.price)}</div></button>
                </div>
              )}
              <a href={`/product/${qi.slug}`} className="mt-1 inline-block text-xs font-bold text-[#c40e5c] underline">{t("View full page →")}</a>
              <div className="mt-4"><div className="text-xs font-bold uppercase tracking-wider text-gray-500">{t("Select size")}</div><div className="mt-2 flex gap-2">{quick.sizes.map((s) => (<button key={s} onClick={() => setQuickSize(s)} className={`h-10 w-12 rounded-xl text-sm font-bold ${quickSize === s ? "bg-[#4a0626] text-white" : "bg-gray-100"}`}>{s}</button>))}</div></div>
              <div className="mt-4 flex items-center gap-3"><div className="flex items-center rounded-full border border-pink-200"><button onClick={() => setQuickQty(Math.max(1, quickQty - 1))} className="px-3 py-2 font-bold">−</button><span className="w-8 text-center font-bold">{quickQty}</span><button onClick={() => setQuickQty(quickQty + 1)} className="px-3 py-2 font-bold">+</button></div><div><span className="font-serif-d text-2xl font-black text-[#c40e5c]">{money(qi.price * quickQty)}</span>{qi.oldPrice && <span className="ml-2 text-sm text-gray-400 line-through">{money(qi.oldPrice * quickQty)}</span>}</div></div>
              <div className="mt-5 grid grid-cols-2 gap-2">
                <button onClick={() => { addToCart(qi.id, quickSize, quickQty); setQuick(null); setCartOpen(true); }} className="rounded-full bg-[#c40e5c] py-3 text-sm font-extrabold text-white disabled:opacity-50" disabled={qi.stock === 0}>{qi.stock === 0 ? "Sold out" : "Add to Bag 🛒"}</button>
                <button onClick={() => { addToCart(qi.id, quickSize, quickQty); setQuick(null); setCheckoutOpen(true); setStep(1); setOrderResult(null); }} className="rounded-full bg-[#4a0626] py-3 text-sm font-extrabold text-white">{t("Buy Now ⚡")}</button>
              </div>
              <div className="mt-4 rounded-2xl bg-[#fff3ef] p-3 text-xs text-[#7a0a3d]">{`🚚 Addis ${SITE.delivery.addis} ETB • Other cities ${SITE.delivery.other} ETB • 💵 ${PAYMENTS.map((x) => x.id).join(" / ")}`}{SITE.exchange ? ` • ↩️ ${SITE.exchange}` : ""}</div>
            </div>
          </div>
        </div>
      )}

      {/* CART DRAWER */}
      {cartOpen && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setCartOpen(false)} />
          <aside className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-pink-100 p-5"><div className="font-serif-d text-xl font-extrabold text-[#7a0a3d]">Your Bag 🛍 ({cartCount})</div><button onClick={() => setCartOpen(false)} className="grid h-9 w-9 place-items-center rounded-full bg-gray-100">✕</button></div>
            <div className="flex-1 overflow-y-auto p-5">
              {cartDetailed.length === 0 ? (
                <div className="grid h-full place-items-center text-center"><div><div className="text-5xl">👗</div><div className="mt-3 font-serif-d text-lg font-bold text-[#7a0a3d]">{t("Your bag is empty")}</div><p className="mt-1 text-sm text-gray-500">{t("Beautiful netela are waiting for you.")}</p><button onClick={() => { setCartOpen(false); document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" }); }} className="mt-4 rounded-full bg-[#c40e5c] px-6 py-2.5 text-sm font-bold text-white">{t("Shop dresses →")}</button></div></div>
              ) : (
                <div className="space-y-3">
                  {cartDetailed.map((c) => (
                    <div key={`${c.id}-${c.size}`} className="flex gap-3 rounded-2xl border border-pink-100 p-3">
                      <img src={c.product.image} alt={c.product.name} className="h-20 w-16 rounded-xl object-cover object-top" />
                      <div className="flex-1"><div className="line-clamp-1 text-sm font-extrabold text-[#4a0626]">{nm(c.product)}</div><div className="text-xs text-gray-500">{lang === "am" ? "መጠን" : "Size"} {c.size} • {money(c.product.price)}</div><div className="mt-1.5 flex items-center justify-between"><div className="flex items-center rounded-full bg-gray-100"><button onClick={() => setCart(cart.map((x) => (x.id === c.id && x.size === c.size ? { ...x, qty: Math.max(1, x.qty - 1) } : x)))} className="px-2.5 py-1 font-bold">−</button><span className="w-6 text-center text-sm font-bold">{c.qty}</span><button onClick={() => setCart(cart.map((x) => (x.id === c.id && x.size === c.size ? { ...x, qty: x.qty + 1 } : x)))} className="px-2.5 py-1 font-bold">+</button></div><button onClick={() => setCart(cart.filter((x) => !(x.id === c.id && x.size === c.size)))} className="text-xs font-bold text-red-500">{t("Remove")}</button></div></div>
                      <div className="text-sm font-extrabold text-[#c40e5c]">{money(c.product.price * c.qty)}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {cartDetailed.length > 0 && (
              <div className="border-t border-pink-100 p-5">
                <div className="space-y-1 text-sm"><div className="flex justify-between"><span className="text-gray-500">{t("Subtotal")}</span><b>{money(subtotal)}</b></div><div className="flex justify-between"><span className="text-gray-500">{lang === "am" ? "ማድረስ" : "Delivery"} ({t(form.city)})</span><b>{money(delivery)}</b></div><div className="flex justify-between border-t border-dashed border-pink-200 pt-2 text-base"><span className="font-extrabold">{t("Total")}</span><span className="font-serif-d font-black text-[#c40e5c]">{money(total)}</span></div></div>
                <button onClick={() => { setCartOpen(false); setCheckoutOpen(true); setStep(1); setOrderResult(null); }} className="mt-3 w-full rounded-full bg-[#c40e5c] py-3.5 text-sm font-extrabold text-white shadow-lg">{t("Checkout →")}</button>
                <div className="mt-2 text-center text-[11px] font-semibold text-gray-500">🔒 {PAYMENTS.map((x) => t(x.id)).join(" • ")}</div>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* CHECKOUT */}
      {checkoutOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/55 p-4 backdrop-blur-sm" onClick={() => setCheckoutOpen(false)}>
          <div className="w-full max-w-2xl rounded-[1.8rem] bg-white p-6 sm:p-8" onClick={(e) => e.stopPropagation()}>
            {step !== 3 && (
              <div className="mb-6 flex items-center gap-2">
                {[1, 2].map((s) => (
                  <div key={s} className="flex flex-1 items-center gap-2">
                    <span className={`grid h-8 w-8 place-items-center rounded-full text-sm font-black ${step >= s ? "bg-[#c40e5c] text-white" : "bg-gray-100 text-gray-400"}`}>{s}</span>
                    <span className={`text-xs font-extrabold uppercase tracking-wider ${step >= s ? "text-[#c40e5c]" : "text-gray-400"}`}>{s === 1 ? "Delivery info" : "Payment"}</span>
                    {s === 1 && <span className="h-0.5 flex-1 rounded bg-pink-100" />}
                  </div>
                ))}
                <button onClick={() => setCheckoutOpen(false)} className="grid h-9 w-9 place-items-center rounded-full bg-gray-100">✕</button>
              </div>
            )}
            {step === 1 && (
              <div>
                <h3 className="font-serif-d text-2xl font-extrabold text-[#4a0626]">{t("Where should we deliver? 🚚")}</h3>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={t("Full name *")} className="rounded-2xl border border-pink-200 px-4 py-3 text-sm outline-none focus:border-[#c40e5c]" />
                  <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder={t("Phone 09... *")} inputMode="tel" className="rounded-2xl border border-pink-200 px-4 py-3 text-sm outline-none focus:border-[#c40e5c]" />
                  <select value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="rounded-2xl border border-pink-200 bg-white px-4 py-3 text-sm outline-none">{CITIES.map((c) => (<option key={c} value={c}>{t(c)}</option>))}</select>
                  <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder={t("Kebele / street / landmark *")} className="rounded-2xl border border-pink-200 px-4 py-3 text-sm outline-none focus:border-[#c40e5c]" />
                </div>
                <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder={t("Notes (size adjustments, delivery time...)")} rows={2} className="mt-3 w-full rounded-2xl border border-pink-200 px-4 py-3 text-sm outline-none focus:border-[#c40e5c]" />
                <div className="mt-4 rounded-2xl bg-[#fff3ef] p-4 text-sm"><div className="flex justify-between"><span>{lang === "am" ? "እቃዎች" : "Items"} ({cartCount})</span><b>{money(subtotal)}</b></div><div className="flex justify-between"><span>{lang === "am" ? `ወደ ${t(form.city)} ማድረስ` : `Delivery to ${form.city}`}</span><b>{money(delivery)}</b></div><div className="mt-1 flex justify-between border-t border-dashed border-orange-200 pt-2 font-extrabold"><span>{t("Total")}</span><span className="text-[#c40e5c]">{money(total)}</span></div></div>
                <button onClick={() => { if (!form.name.trim() || !form.phone.trim() || !form.address.trim()) { setToast(t("Fill name, phone & address")); return; } setStep(2); }} className="mt-4 w-full rounded-full bg-[#c40e5c] py-3.5 text-sm font-extrabold text-white">{t("Continue to payment →")}</button>
              </div>
            )}
            {step === 2 && (
              <div>
                <h3 className="font-serif-d text-2xl font-extrabold text-[#4a0626]">{t("Choose payment 🇪🇹")}</h3>
                <p className="mt-1 text-sm text-gray-500">{lang === "am" ? "የሚከፈል ጠቅላላ:" : "Total to pay:"} <b className="text-[#c40e5c]">{money(total)}</b> {lang === "am" ? "(ማድረስን ጨምሮ)" : "(incl. delivery)"}</p>
                <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                  {PAYMENTS.map((p) => (
                    <button key={p.id} onClick={() => setPayMethod(p.id)} className={`rounded-2xl border-2 p-3.5 text-left transition ${payMethod === p.id ? "border-[#c40e5c] bg-pink-50/60 shadow-lg" : "border-gray-100 hover:border-pink-200"}`}>
                      <div className="flex items-center gap-2.5"><span className="grid h-10 w-10 place-items-center rounded-xl text-base font-black text-white" style={{ background: p.color }}>{p.icon}</span><div><div className="flex items-center gap-2 text-sm font-extrabold text-[#4a0626]">{t(p.id)}{payMethod === p.id && <span className="text-[#c40e5c]">●</span>}</div><div className="text-[11px] text-gray-500">{t(p.tagline)}</div></div></div>
                      <div className="mt-2 rounded-xl px-2.5 py-1.5 font-mono text-xs font-bold" style={{ background: p.bg, color: p.color }}>{t(p.account)}</div>
                    </button>
                  ))}
                </div>
                <div className="mt-3 rounded-2xl bg-gray-50 p-3.5 text-xs leading-relaxed text-gray-600">ℹ️ {t(PAYMENTS.find((p) => p.id === payMethod)?.how ?? "")}</div>
                {payMethod !== "Cash on Delivery" && payMethod !== "Chapa" && (
                  <input value={payPhone} onChange={(e) => setPayPhone(e.target.value)} placeholder={`Your ${payMethod} phone number`} inputMode="tel" className="mt-3 w-full rounded-2xl border border-pink-200 px-4 py-3 text-sm outline-none focus:border-[#c40e5c]" />
                )}
                {orderError && <div role="alert" className="mt-3 rounded-2xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">{orderError} <a className="underline" href={`https://t.me/${SITE.telegram}`}>{t("Order on Telegram")}</a></div>}
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button onClick={() => setStep(1)} className="rounded-full border-2 border-gray-200 py-3 text-sm font-bold">{t("← Back")}</button>
                  <button onClick={placeOrder} disabled={placing} className="rounded-full bg-[#0a7a3d] py-3 text-sm font-extrabold text-white disabled:opacity-60">{placing ? (lang === "am" ? "ትዕዛዝ እየተላከ ነው..." : "Placing order...") : lang === "am" ? `${money(total)} ክፈል →` : `Pay ${money(total)} →`}</button>
                </div>
              </div>
            )}
            {step === 3 && orderResult && (
              <div className="py-4 text-center">
                <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-green-100 text-4xl">✓</div>
                <h3 className="font-serif-d mt-4 text-3xl font-black text-[#0a7a3d]">{t("Order received!")}</h3>
                <div className="mx-auto mt-2 inline-flex items-center gap-2 rounded-full bg-gray-100 px-4 py-1.5 font-mono text-sm font-bold">{lang === "am" ? "ትዕዛዝ" : "Order"} {orderResult.orderNumber}</div>
                <div className="mx-auto mt-4 max-w-md rounded-3xl bg-[#fff3ef] p-5 text-left text-sm leading-relaxed text-[#4a0626]">
                  <div className="font-extrabold">💰 {money(orderResult.total)} {lang === "am" ? "በ" : "via"} {t(orderResult.method)}</div>
                  <div className="mt-1.5">{orderResult.message}</div>
                  <div className="mt-2 border-t border-dashed border-orange-200 pt-2 text-xs text-gray-600">{lang === "am" ? <>ለማረጋግጥ ወደ <b>{form.phone || "እርስዎ"}</b> እንደውላለን። ወደ <b>{t(form.city)}</b> እናደርሳለን።</> : <>We will call <b>{form.phone || "you"}</b> to confirm. Delivery to <b>{form.city}</b>.</>}</div>
                </div>
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  <a href={`https://t.me/${SITE.telegram}`} className="rounded-full bg-[#229ED9] px-6 py-2.5 text-sm font-bold text-white">{t("Confirm on Telegram ✈️")}</a>
                  <button onClick={() => { setCheckoutOpen(false); setStep(1); setOrderResult(null); }} className="rounded-full bg-[#4a0626] px-6 py-2.5 text-sm font-bold text-white">{t("Continue shopping →")}</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* FLOATING */}
      <div className="fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom))] right-4 z-40 flex flex-col items-end gap-2 sm:right-5">
        {showTop && <button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="grid h-11 w-11 place-items-center rounded-full bg-white text-lg shadow-xl ring-1 ring-pink-200" aria-label="Top">↑</button>}
        <a href={`https://t.me/${SITE.telegram}`} aria-label="Telegram" className="grid h-11 w-11 place-items-center rounded-full bg-[#229ED9] text-xl text-white shadow-2xl">✈️</a>
      </div>

      {/* TOAST */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-[#2a0318] px-6 py-3 text-sm font-bold text-white shadow-2xl">{toast}</div>
      )}
    </div>
  );
}
