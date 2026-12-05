import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import EnquiryForm from "../components/EnquiryForm";
import ProductCard, { Art } from "../components/ProductCard";
import { availabilityLabel, inr, opt } from "../lib/format";
import { JsonLd, Product, useGet, usePageMeta, useSettings } from "../lib/store";
import { productLink } from "../lib/whatsapp";

export default function ProductPage() {
  const { slug } = useParams();
  const [img, setImg] = useState(0);
  const { contact } = useSettings();
  const res = useGet<Product & { related: Product[] }>(`/products/${slug}`);
  const p = res.data;
  usePageMeta(p ? `${p.name} | Sri Balaji Cards` : "Sri Balaji Cards", p ? p.description.slice(0, 160) : "Invitation cards from Hyderabad", p?.images[0] ? opt(p.images[0].url, 1200) : undefined);
  if (res.error === "not-found") return <p className="px-5 py-24 text-center">Card not found. <Link className="text-gold underline" to="/collections/all">See all cards</Link></p>;
  if (res.error) return <p role="alert" className="px-5 py-24 text-center text-red-300">{res.error}</p>;
  if (!p) return <p className="px-5 py-24 text-center text-ivory/60">Loading…</p>;
  const n = Math.max(p.images.length, 1);
  const ld = { "@context": "https://schema.org", "@type": "Product", name: p.name, description: p.description, sku: p.code, brand: { "@type": "Brand", name: "Sri Balaji Cards" },
    ...(p.images.length ? { image: p.images.map(i => opt(i.url, 1200)) } : {}),
    ...(p.pricing === "FIXED" && p.pricePaise ? { offers: { "@type": "Offer", priceCurrency: "INR", price: (p.pricePaise / 100).toFixed(2), url: window.location.href,
      availability: p.availability === "OUT_OF_STOCK" ? "https://schema.org/OutOfStock" : "https://schema.org/InStock" } } : {}) };
  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      <JsonLd data={ld} />
      <p className="text-sm text-ivory/60"><Link to="/collections/all" className="hover:text-gold">All cards</Link> / <Link to={`/collections/${p.category.slug}`} className="hover:text-gold">{p.category.name}</Link></p>
      <div className="mt-6 grid gap-10 md:grid-cols-2">
        <div>
          <Art p={p} i={img} w={1000} className="aspect-[4/5] w-full" />
          {n > 1 && <div className="mt-3 flex gap-3">{p.images.map((_, i) => (
            <button key={i} onClick={() => setImg(i)} aria-label={`Image ${i + 1}`} aria-current={i === img} className={`w-20 ${i === img ? "ring-2 ring-gold" : "opacity-70"}`}><Art p={p} i={i} w={200} className="aspect-[3/4] w-full" /></button>))}</div>}
        </div>
        <div>
          <h1 className="text-4xl md:text-5xl">{p.name}</h1>
          <p className="mt-2 text-sm text-ivory/60">Product ID {p.code} · {availabilityLabel[p.availability]}</p>
          <p className="mt-6 text-2xl text-gold">{p.pricing === "FIXED" && p.pricePaise ? `${inr(p.pricePaise)} per card` : "Price on enquiry"}</p>
          <p className="mt-6 max-w-md whitespace-pre-line leading-relaxed text-ivory/80">{p.description}</p>
          <a href={productLink(contact.whatsapp, p)} target="_blank" rel="noopener noreferrer" className="btn btn-gold mt-8">Enquire on WhatsApp</a>
          <p className="mt-3 text-sm text-ivory/55">Opens WhatsApp with this card's name, ID and link filled in.</p>
          <div className="mt-8 max-w-md"><EnquiryForm productCode={p.code} productName={p.name} /></div>
        </div>
      </div>
      {p.related.length > 0 && <section className="mt-20"><h2 className="text-3xl">More in {p.category.name}</h2>
        <div className="mt-6 grid grid-cols-2 gap-6 md:grid-cols-4">{p.related.map(r => <ProductCard key={r.code} p={r} />)}</div></section>}
    </div>
  );
}
