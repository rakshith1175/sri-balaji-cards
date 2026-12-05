import { useEffect, useState } from "react";
import { api, errText, when } from "./api";
interface Stats { products: number; categories: number; enquiries: number; newEnquiries: number; last7: number; last30: number;
  featured: { code: string; name: string }[]; recent: { id: string; name: string; phone: string; createdAt: string; status: string; product: { name: string } | null }[] }
export default function Dashboard() {
  const [s, setS] = useState<Stats | null>(null), [err, setErr] = useState("");
  useEffect(() => { api<Stats>("/admin/stats").then(setS).catch(e => setErr(errText(e))); }, []);
  if (err) return <p role="alert" className="text-red-300">{err}</p>;
  if (!s) return <p>Loading…</p>;
  const tiles = [["Products", s.products], ["Categories", s.categories], ["Enquiries", s.enquiries], ["New enquiries", s.newEnquiries], ["Last 7 days", s.last7], ["Last 30 days", s.last30]];
  return (
    <div className="space-y-10">
      <h1 className="text-4xl">Dashboard</h1>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">{tiles.map(([l, n]) => <div key={l} className="border border-gold/20 p-4"><p className="text-3xl text-gold">{n}</p><p className="text-sm text-ivory/70">{l}</p></div>)}</div>
      <section><h2 className="text-2xl">Recent enquiries</h2>
        {s.recent.length === 0 ? <p className="mt-3 text-ivory/70">No enquiries yet. They appear here when customers use the enquiry form.</p> :
          <ul className="mt-3 divide-y divide-gold/10">{s.recent.map(e => <li key={e.id} className="py-2 text-sm">{e.name} · {e.phone} · {e.product?.name ?? "General"} · {when(e.createdAt)} · {e.status.toLowerCase()}</li>)}</ul>}</section>
      <section><h2 className="text-2xl">Featured on the home page</h2>
        <p className="mt-3 text-sm text-ivory/80">{s.featured.length ? s.featured.map(f => `${f.name} (${f.code})`).join(", ") : "No featured products. Turn on Featured when editing a product."}</p></section>
    </div>
  );
}
