import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import { Category, Product, useGet, usePageMeta } from "../lib/store";

export default function Catalogue() {
  const { slug = "all" } = useParams();
  const [q, setQ] = useState(""), [dq, setDq] = useState(""), [sort, setSort] = useState("featured");
  useEffect(() => { const t = setTimeout(() => setDq(q), 300); return () => clearTimeout(t); }, [q]);
  const cats = useGet<Category[]>("/categories");
  const res = useGet<{ total: number; items: Product[] }>(`/products?category=${encodeURIComponent(slug)}&q=${encodeURIComponent(dq)}&sort=${sort}&limit=100`);
  const cat = cats.data?.find(c => c.slug === slug);
  const title = slug === "all" ? "All invitation cards" : cat?.name ?? "Invitation cards";
  usePageMeta(`${title} | Sri Balaji Cards`, `Browse ${title.toLowerCase()} from Sri Balaji Cards, Hyderabad. Enquire on WhatsApp.`);
  if (cats.data && slug !== "all" && !cat) return <p className="px-5 py-24 text-center">Collection not found. <Link className="text-gold underline" to="/collections/all">See all cards</Link></p>;
  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      <h1 className="text-4xl md:text-5xl">{title}</h1>
      <div className="mt-8 flex flex-wrap gap-2" aria-label="Categories">
        {[{ slug: "all", name: "All" }, ...(cats.data ?? [])].map(c => (
          <Link key={c.slug} to={`/collections/${c.slug}`} className={`rounded-full border px-4 py-1.5 text-sm ${c.slug === slug ? "border-gold bg-gold text-ink" : "border-gold/30 hover:border-gold"}`}>{c.name}</Link>))}
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search by name or ID" aria-label="Search cards" className="inp max-w-xs" />
        <select value={sort} onChange={e => setSort(e.target.value)} aria-label="Sort" className="inp w-auto">
          <option value="featured">Featured first</option><option value="name">Name</option><option value="price_asc">Price, low to high</option><option value="price_desc">Price, high to low</option>
        </select>
      </div>
      {res.error ? <p role="alert" className="mt-16 text-red-300">{res.error}</p> : !res.data ? <p className="mt-16 text-ivory/60">Loading cards…</p> :
        res.data.items.length === 0 ? <p className="mt-16 text-ivory/70">{dq ? `No cards match "${dq}". Clear the search or pick another collection.` : "No cards in this collection yet."}</p> :
        <div className="mt-10 grid grid-cols-2 gap-6 md:grid-cols-4">{res.data.items.map(p => <ProductCard key={p.code} p={p} />)}</div>}
    </div>
  );
}
