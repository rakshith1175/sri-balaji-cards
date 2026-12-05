import { useCallback, useEffect, useState } from "react";
import { api, errText } from "./api";
interface Cat { id: string; name: string; slug: string; _count: { products: number } }
export default function Categories() {
  const [cats, setCats] = useState<Cat[]>([]), [name, setName] = useState(""), [msg, setMsg] = useState("");
  const load = useCallback(() => api<Cat[]>("/admin/categories").then(setCats).catch(e => setMsg(errText(e))), []);
  useEffect(() => { load(); }, [load]);
  const run = async (fn: () => Promise<unknown>) => { setMsg(""); try { await fn(); await load(); } catch (e) { setMsg(errText(e)); } };
  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-4xl">Categories</h1>
      <form className="flex gap-2" onSubmit={e => { e.preventDefault(); run(async () => { await api("/admin/categories", "POST", { name }); setName(""); }); }}>
        <input className="inp" placeholder="New category name" value={name} onChange={e => setName(e.target.value)} aria-label="New category name" required minLength={2} />
        <button className="btn btn-gold shrink-0">Add</button>
      </form>
      {msg && <p role="alert" className="text-sm text-red-300">{msg}</p>}
      <ul className="divide-y divide-gold/10">{cats.map(c => (
        <li key={c.id} className="flex items-center justify-between gap-3 py-3">
          <span>{c.name} <span className="text-xs text-ivory/50">({c._count.products} products)</span></span>
          <span className="flex gap-4 text-sm">
            <button className="text-gold" onClick={() => { const n = window.prompt("Rename category", c.name); if (n && n.trim().length > 1) run(() => api(`/admin/categories/${c.id}`, "PUT", { name: n.trim() })); }}>Rename</button>
            <button className="text-red-300" onClick={() => window.confirm(`Delete "${c.name}"?`) && run(() => api(`/admin/categories/${c.id}`, "DELETE"))}>Delete</button>
          </span>
        </li>))}</ul>
    </div>
  );
}
