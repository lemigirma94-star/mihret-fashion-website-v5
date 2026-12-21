"use client";

import { useCallback, useEffect, useState } from "react";

type Item = { productName: string; size: string | null; qty: number; price: number };
type Order = { id: number; orderNumber: string; customerName: string; phone: string; city: string; address: string; total: number; paymentMethod: string; paymentStatus: string | null; status: string | null; notes: string | null; createdAt: string; items: Item[] };
type Prod = { id: number; name: string; price: number; oldPrice: number | null; stock: number | null };
type Msg = { id: number; name?: string; phone?: string; message?: string; email?: string; createdAt: string };

const STATUS = ["pending", "confirmed", "shipped", "delivered", "cancelled"];
const PAY = ["pending", "paid", "pay-on-delivery", "failed", "refunded"];

export default function AdminPage() {
  const [key, setKey] = useState("");
  const [authed, setAuthed] = useState(false);
  const [tab, setTab] = useState<"orders" | "products" | "messages" | "subscribers">("orders");
  const [orders, setOrders] = useState<Order[]>([]);
  const [prods, setProds] = useState<Prod[]>([]);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [subs, setSubs] = useState<Msg[]>([]);
  const [err, setErr] = useState("");

  const api = useCallback(
    async (path: string, init?: RequestInit) => {
      const r = await fetch(path, { ...init, headers: { "Content-Type": "application/json", "x-admin-key": key, ...(init?.headers ?? {}) } });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || `Error ${r.status}`);
      return d;
    },
    [key]
  );

  const load = useCallback(async () => {
    setErr("");
    try {
      if (tab === "orders") setOrders((await api("/api/admin/orders")).orders);
      if (tab === "products") setProds((await api("/api/admin/products")).products);
      if (tab === "messages") setMsgs((await api("/api/admin/contacts")).rows);
      if (tab === "subscribers") setSubs((await api("/api/admin/newsletter")).rows);
      setAuthed(true);
      try { sessionStorage.setItem("mf-admin", key); } catch {}
    } catch (e) {
      setAuthed(false);
      setErr(e instanceof Error ? e.message : "Failed");
    }
  }, [api, tab, key]);

  useEffect(() => {
    try { const k = sessionStorage.getItem("mf-admin"); if (k) setKey(k); } catch {}
  }, []);
  useEffect(() => { if (authed) load(); }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps

  const patch = async (path: string, body: object) => {
    try { await api(path, { method: "PATCH", body: JSON.stringify(body) }); await load(); } catch (e) { setErr(e instanceof Error ? e.message : "Failed"); }
  };

  if (!authed)
    return (
      <main className="mx-auto max-w-sm p-8">
        <h1 className="text-2xl font-bold">Mihret Fashion admin</h1>
        <input type="password" value={key} onChange={(e) => setKey(e.target.value)} onKeyDown={(e) => e.key === "Enter" && load()} placeholder="Admin key" className="mt-4 w-full rounded border p-2" />
        <button onClick={load} className="mt-3 w-full rounded bg-[#c40e5c] p-2 font-bold text-white">Sign in</button>
        {err && <p className="mt-3 text-sm text-red-600">{err}</p>}
      </main>
    );

  return (
    <main className="mx-auto max-w-6xl p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="mr-4 text-xl font-bold">Admin</h1>
        {(["orders", "products", "messages", "subscribers"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${tab === t ? "bg-[#c40e5c] text-white" : "bg-gray-100"}`}>{t}</button>
        ))}
        <button onClick={load} className="ml-auto rounded-full border px-4 py-1.5 text-sm">Refresh</button>
      </div>
      {err && <p className="mt-3 text-sm text-red-600">{err}</p>}

      {tab === "orders" && (
        <div className="mt-4 space-y-3">
          {orders.length === 0 && <p className="text-gray-500">No orders yet.</p>}
          {orders.map((o) => (
            <div key={o.id} className="rounded-xl border bg-white p-4 text-sm">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <b className="font-mono">{o.orderNumber}</b>
                <span>{new Date(o.createdAt).toLocaleString()}</span>
                <b className="text-[#c40e5c]">{o.total.toLocaleString()} ETB</b>
                <span>{o.paymentMethod}</span>
              </div>
              <div className="mt-1">{o.customerName} • <a className="underline" href={`tel:${o.phone}`}>{o.phone}</a> • {o.city}, {o.address}</div>
              {o.notes && <div className="text-gray-500">Note: {o.notes}</div>}
              <ul className="mt-1 list-disc pl-5 text-gray-700">{o.items.map((i, n) => <li key={n}>{i.qty}× {i.productName} ({i.size}) — {i.price.toLocaleString()}</li>)}</ul>
              <div className="mt-2 flex flex-wrap gap-3">
                <label>Order <select value={o.status ?? "pending"} onChange={(e) => patch(`/api/admin/orders/${o.id}`, { status: e.target.value })} className="rounded border p-1">{STATUS.map((s) => <option key={s}>{s}</option>)}</select></label>
                <label>Payment <select value={o.paymentStatus ?? "pending"} onChange={(e) => patch(`/api/admin/orders/${o.id}`, { paymentStatus: e.target.value })} className="rounded border p-1">{PAY.map((s) => <option key={s}>{s}</option>)}</select></label>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "products" && (
        <table className="mt-4 w-full text-sm">
          <thead><tr className="text-left text-gray-500"><th>#</th><th>Name</th><th>Price</th><th>Old price</th><th>Stock</th></tr></thead>
          <tbody>
            {prods.map((p) => (
              <tr key={p.id} className="border-t">
                <td className="py-1">{p.id}</td><td>{p.name}</td>
                {(["price", "oldPrice", "stock"] as const).map((f) => (
                  <td key={f}><input defaultValue={p[f] ?? ""} type="number" min={0} className="w-24 rounded border p-1" onBlur={(e) => { const v = e.target.value; if (String(p[f] ?? "") !== v) patch(`/api/admin/products/${p.id}`, { [f]: v === "" ? null : Number(v) }); }} /></td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {tab === "messages" && <div className="mt-4 space-y-2">{msgs.map((m) => <div key={m.id} className="rounded-xl border bg-white p-3 text-sm"><b>{m.name}</b> • {m.phone} • <span className="text-gray-500">{new Date(m.createdAt).toLocaleString()}</span><p>{m.message}</p></div>)}{msgs.length === 0 && <p className="text-gray-500">No messages.</p>}</div>}
      {tab === "subscribers" && <ul className="mt-4 text-sm">{subs.map((m) => <li key={m.id}>{m.email} <span className="text-gray-500">{new Date(m.createdAt).toLocaleDateString()}</span></li>)}{subs.length === 0 && <p className="text-gray-500">No subscribers.</p>}</ul>}
    </main>
  );
}
