import { useEffect, useState } from "react";
import { api, errText, when } from "./api";
interface Enq { id: string; name: string; phone: string; message: string; status: "NEW" | "CONTACTED" | "COMPLETED"; createdAt: string; product: { code: string; name: string } | null }
export default function Enquiries() {
  const [list, setList] = useState<Enq[]>([]), [q, setQ] = useState(""), [status, setStatus] = useState(""), [err, setErr] = useState("");
  const load = () => api<Enq[]>(`/admin/enquiries?q=${encodeURIComponent(q)}&status=${status}`).then(setList).catch(e => setErr(errText(e)));
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [q, status]); // eslint-disable-line
  const set = async (id: string, s: string) => { try { await api(`/admin/enquiries/${id}/status`, "PATCH", { status: s }); load(); } catch (e) { setErr(errText(e)); } };
  return (
    <div className="space-y-6">
      <h1 className="text-4xl">Enquiries</h1>
      <div className="flex flex-wrap gap-3">
        <input className="inp max-w-xs" placeholder="Search name, phone or message" aria-label="Search enquiries" value={q} onChange={e => setQ(e.target.value)} />
        <select className="inp w-auto" aria-label="Status" value={status} onChange={e => setStatus(e.target.value)}><option value="">All statuses</option><option value="NEW">New</option><option value="CONTACTED">Contacted</option><option value="COMPLETED">Completed</option></select>
      </div>
      {err && <p role="alert" className="text-sm text-red-300">{err}</p>}
      {list.length === 0 ? <p className="text-ivory/70">No enquiries found.</p> : (
        <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm">
          <thead className="text-ivory/60"><tr><th className="py-2 pr-3">When</th><th className="pr-3">Customer</th><th className="pr-3">Interested in</th><th className="pr-3">Message</th><th>Status</th></tr></thead>
          <tbody className="divide-y divide-gold/10">{list.map(e => (
            <tr key={e.id} className="align-top"><td className="py-3 pr-3 whitespace-nowrap">{when(e.createdAt)}</td>
              <td className="pr-3">{e.name}<br /><a className="text-gold" href={`tel:${e.phone}`}>{e.phone}</a></td>
              <td className="pr-3">{e.product ? `${e.product.name} (${e.product.code})` : "General"}</td><td className="pr-3 max-w-xs">{e.message}</td>
              <td><select className="inp w-auto" value={e.status} aria-label={`Status for ${e.name}`} onChange={ev => set(e.id, ev.target.value)}><option value="NEW">New</option><option value="CONTACTED">Contacted</option><option value="COMPLETED">Completed</option></select></td></tr>))}</tbody>
        </table></div>)}
    </div>
  );
}
