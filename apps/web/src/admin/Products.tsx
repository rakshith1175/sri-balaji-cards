import { FormEvent, useCallback, useEffect, useState } from "react";
import { api, errText } from "./api";

interface Img { id: string; url: string; alt: string | null }
interface Prod { id: string; code: string; slug: string; name: string; description: string; categoryId: string; category: { name: string };
  pricingMode: "FIXED" | "ENQUIRY"; pricePaise: number | null; availability: string; featured: boolean; published: boolean; images: Img[] }
interface Cat { id: string; name: string }
interface Sig { cloudName: string; apiKey: string; timestamp: number; folder: string; signature: string; allowed_formats: string }
const blank = { name: "", description: "", categoryId: "", pricingMode: "ENQUIRY", price: "", availability: "MADE_TO_ORDER", featured: false, published: true };
type Form = typeof blank;

export default function Products() {
  const [list, setList] = useState<Prod[]>([]), [cats, setCats] = useState<Cat[]>([]), [q, setQ] = useState("");
  const [editing, setEditing] = useState<Prod | "new" | null>(null), [form, setForm] = useState<Form>(blank), [msg, setMsg] = useState(""), [imgUrl, setImgUrl] = useState("");
  const load = useCallback(() => api<Prod[]>(`/admin/products?q=${encodeURIComponent(q)}`).then(setList).catch(e => setMsg(errText(e))), [q]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);
  useEffect(() => { api<Cat[]>("/admin/categories").then(setCats).catch(() => {}); }, []);

  const open = (p: Prod | "new") => {
    setMsg(""); setImgUrl(""); setEditing(p);
    setForm(p === "new" ? { ...blank, categoryId: cats[0]?.id ?? "" } : { name: p.name, description: p.description, categoryId: p.categoryId, pricingMode: p.pricingMode,
      price: p.pricePaise != null ? String(p.pricePaise / 100) : "", availability: p.availability, featured: p.featured, published: p.published });
  };
  const body = () => ({ name: form.name, description: form.description, categoryId: form.categoryId, pricingMode: form.pricingMode, availability: form.availability,
    featured: form.featured, published: form.published, priceRupees: form.pricingMode === "FIXED" && form.price !== "" ? Number(form.price) : null });
  const save = async (e: FormEvent) => {
    e.preventDefault(); setMsg("");
    try {
      const saved = editing === "new" ? await api<Prod>("/admin/products", "POST", body()) : await api<Prod>(`/admin/products/${(editing as Prod).id}`, "PUT", body());
      setEditing(saved); setMsg("Saved"); load();
    } catch (x) { setMsg(errText(x)); }
  };
  const refresh = async (id: string) => { const p = await api<Prod>(`/admin/products/${id}`); setEditing(p); load(); };
  const imgOp = async (fn: () => Promise<unknown>) => { try { await fn(); await refresh((editing as Prod).id); } catch (x) { setMsg(errText(x)); } };
  const move = (i: number, d: number) => { const p = editing as Prod; const ids = p.images.map(x => x.id); const j = i + d; if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]]; imgOp(() => api(`/admin/products/${p.id}/images/order`, "PUT", { ids })); };
  const [canUpload, setCanUpload] = useState(false), [busy, setBusy] = useState(false);
  useEffect(() => { api<{ enabled: boolean }>("/admin/uploads/config").then(c => setCanUpload(c.enabled)).catch(() => {}); }, []);
  const upload = async (files: FileList | null) => {
    if (!files || !editing || editing === "new") return;
    setBusy(true); setMsg("");
    try {
      for (const file of Array.from(files)) {
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error(`${file.name}: use a JPG, PNG or WebP photo`);
        if (file.size > 8 * 1024 * 1024) throw new Error(`${file.name} is over 8 MB. Choose a smaller photo.`);
        const sig = await api<Sig>("/admin/uploads/sign", "POST", {});
        const fd = new FormData();
        fd.append("file", file); fd.append("api_key", sig.apiKey); fd.append("timestamp", String(sig.timestamp)); fd.append("signature", sig.signature);
        fd.append("folder", sig.folder); fd.append("allowed_formats", sig.allowed_formats);
        const r = await fetch(`https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`, { method: "POST", body: fd });
        const up = await r.json(); if (!r.ok) throw new Error(up.error?.message ?? "Upload failed");
        await api(`/admin/products/${editing.id}/images`, "POST", { url: up.secure_url, publicId: up.public_id, alt: editing.name });
      }
      await refresh(editing.id);
    } catch (x) { setMsg(errText(x)); } finally { setBusy(false); }
  };
  const set = (k: keyof Form, v: string | boolean) => setForm({ ...form, [k]: v });

  if (editing) {
    const p = editing === "new" ? null : editing;
    return (
      <div className="max-w-2xl space-y-6">
        <button className="text-sm text-gold" onClick={() => { setEditing(null); load(); }}>Back to products</button>
        <h1 className="text-4xl">{p ? `Edit ${p.code}` : "Add product"}</h1>
        <form onSubmit={save} className="space-y-4">
          <div><label className="lbl">Name</label><input className="inp" value={form.name} onChange={e => set("name", e.target.value)} required minLength={2} /></div>
          <div><label className="lbl">Description</label><textarea className="inp" rows={4} value={form.description} onChange={e => set("description", e.target.value)} required /></div>
          <div className="grid gap-4 md:grid-cols-2">
            <div><label className="lbl">Category</label><select className="inp" value={form.categoryId} onChange={e => set("categoryId", e.target.value)} required><option value="" disabled>Choose…</option>{cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            <div><label className="lbl">Availability</label><select className="inp" value={form.availability} onChange={e => set("availability", e.target.value)}><option value="IN_STOCK">In stock</option><option value="MADE_TO_ORDER">Made to order</option><option value="OUT_OF_STOCK">Out of stock</option></select></div>
            <div><label className="lbl">Pricing</label><select className="inp" value={form.pricingMode} onChange={e => set("pricingMode", e.target.value)}><option value="ENQUIRY">Price on enquiry</option><option value="FIXED">Fixed price</option></select></div>
            {form.pricingMode === "FIXED" && <div><label className="lbl">Price per card (₹)</label><input className="inp" type="number" min={0} step="0.5" value={form.price} onChange={e => set("price", e.target.value)} required /></div>}
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.featured} onChange={e => set("featured", e.target.checked)} /> Featured on the home page</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.published} onChange={e => set("published", e.target.checked)} /> Visible to customers</label>
          <div className="flex gap-3"><button className="btn btn-gold">Save product</button>
            {p && <a className="btn btn-line" href={`/cards/${p.slug}`} target="_blank" rel="noopener noreferrer">Preview</a>}</div>
        </form>
        {msg && <p role="status" className={`text-sm ${msg === "Saved" ? "text-gold" : "text-red-300"}`}>{msg}</p>}
        {p ? (
          <section className="space-y-3"><h2 className="text-2xl">Images</h2>
            <ul className="space-y-2">{p.images.map((im, i) => (
              <li key={im.id} className="flex items-center gap-3"><img src={im.url} alt={im.alt ?? ""} className="h-16 w-12 object-cover" loading="lazy" />
                <span className="min-w-0 flex-1 truncate text-xs text-ivory/60">{im.url}</span>
                <button className="text-sm text-gold" onClick={() => move(i, -1)} aria-label="Move up">Up</button><button className="text-sm text-gold" onClick={() => move(i, 1)} aria-label="Move down">Down</button>
                <button className="text-sm text-red-300" onClick={() => imgOp(() => api(`/admin/products/${p.id}/images/${im.id}`, "DELETE"))}>Remove</button></li>))}</ul>
            {canUpload ? <div><label className="btn btn-line cursor-pointer">{busy ? "Uploading…" : "Upload photos"}<input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden disabled={busy} onChange={e => { upload(e.target.files); e.target.value = ""; }} /></label>
              <p className="mt-2 text-xs text-ivory/50">JPG, PNG or WebP, up to 8 MB each, up to 12 photos. The first photo is the main one.</p></div> :
            <><div className="flex gap-2"><input className="inp" placeholder="Image link starting with https://" value={imgUrl} onChange={e => setImgUrl(e.target.value)} aria-label="Image link" />
              <button className="btn btn-line shrink-0" onClick={() => imgOp(async () => { await api(`/admin/products/${p.id}/images`, "POST", { url: imgUrl }); setImgUrl(""); })}>Add image</button></div>
              <p className="text-xs text-ivory/50">Photo upload is off because image storage (Cloudinary) is not set up yet. You can paste an image link for now.</p></>}
          </section>) : <p className="text-sm text-ivory/60">Save the product first, then you can add images.</p>}
      </div>
    );
  }
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-4xl">Products</h1><button className="btn btn-gold" onClick={() => open("new")}>Add product</button></div>
      <input className="inp max-w-xs" placeholder="Search by name or ID" aria-label="Search products" value={q} onChange={e => setQ(e.target.value)} />
      {msg && <p role="alert" className="text-sm text-red-300">{msg}</p>}
      {list.length === 0 ? <p className="text-ivory/70">No products yet.</p> : (
        <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm">
          <thead className="text-ivory/60"><tr><th className="py-2 pr-3">ID</th><th className="pr-3">Name</th><th className="pr-3">Category</th><th className="pr-3">Price</th><th className="pr-3">Status</th><th /></tr></thead>
          <tbody className="divide-y divide-gold/10">{list.map(p => (
            <tr key={p.id}><td className="py-3 pr-3">{p.code}</td><td className="pr-3">{p.name}{p.featured && <span className="ml-2 text-xs text-gold">featured</span>}</td><td className="pr-3">{p.category.name}</td>
              <td className="pr-3">{p.pricePaise != null ? `₹${p.pricePaise / 100}` : "Enquiry"}</td><td className="pr-3">{p.published ? "Visible" : "Hidden"}</td>
              <td className="whitespace-nowrap"><button className="mr-4 text-gold" onClick={() => open(p)}>Edit</button>
                <button className="text-red-300" onClick={async () => { if (window.confirm(`Delete "${p.name}"? This cannot be undone.`)) { try { await api(`/admin/products/${p.id}`, "DELETE"); load(); } catch (e) { setMsg(errText(e)); } } }}>Delete</button></td></tr>))}</tbody>
        </table></div>)}
    </div>
  );
}
