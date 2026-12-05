import { Link } from "react-router-dom";
import { availabilityLabel, inr, opt } from "../lib/format";
import type { Product } from "../lib/store";

export function Art({ p, i = 0, w = 600, className = "" }: { p: Product; i?: number; w?: number; className?: string }) {
  const im = p.images[i];
  if (im) return <img src={opt(im.url, w)} alt={im.alt ?? p.name} loading="lazy" decoding="async" className={`object-cover ${className}`} />;
  const h = [...p.code].reduce((a, c) => a + c.charCodeAt(0), 0) % 360; // stable colour per card until a photo is uploaded
  return <div className={`flex items-center justify-center border border-gold/20 p-6 text-center ${className}`} style={{ background: `linear-gradient(150deg, hsl(${h} 25% 16%), hsl(${h} 30% 6%))` }} role="img" aria-label={`${p.name} (photo coming soon)`}>
    <span className="font-serif text-xl text-gold">{p.name}</span></div>;
}

export default function ProductCard({ p }: { p: Product }) {
  return (
    <Link to={`/cards/${p.slug}`} className="group block">
      <Art p={p} className="aspect-[3/4] w-full transition-transform duration-500 group-hover:-translate-y-1" />
      <div className="mt-3 flex items-baseline justify-between gap-3">
        <h3 className="text-lg">{p.name}</h3>
        <span className="shrink-0 text-sm text-gold">{p.pricing === "FIXED" && p.pricePaise ? inr(p.pricePaise) : "Ask for price"}</span>
      </div>
      <p className="text-sm text-ivory/60">{p.code} · {availabilityLabel[p.availability]}</p>
    </Link>
  );
}
