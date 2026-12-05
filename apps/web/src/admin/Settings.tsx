import { useEffect, useState } from "react";
import { api, errText } from "./api";
type Contact = { whatsapp: string; phone: string; email: string; address: string; city: string; mapsUrl: string };
type Business = { name: string; tagline: string; about: string };
type Banner = { title: string; subtitle: string; link: string };
const C0: Contact = { whatsapp: "919290127449", phone: "", email: "", address: "", city: "Hyderabad, Telangana", mapsUrl: "" };
const B0: Business = { name: "Sri Balaji Cards", tagline: "", about: "" };

export default function Settings() {
  const [c, setC] = useState<Contact>(C0), [b, setB] = useState<Business>(B0), [banners, setBanners] = useState<Banner[]>([]), [msg, setMsg] = useState("");
  useEffect(() => { api<{ contact?: Contact; business?: Business; banners?: Banner[] }>("/admin/settings").then(s => {
    if (s.contact) setC({ ...C0, ...s.contact }); if (s.business) setB({ ...B0, ...s.business }); if (s.banners) setBanners(s.banners); }).catch(e => setMsg(errText(e))); }, []);
  const save = async (key: string, value: unknown) => { setMsg(""); try { await api(`/admin/settings/${key}`, "PUT", value); setMsg("Saved"); } catch (e) { setMsg(errText(e)); } };
  const f = <T extends object>(o: T, set: (v: T) => void, k: keyof T, label: string, area = false) => (
    <div><label className="lbl">{label}</label>{area ? <textarea className="inp" rows={3} value={String(o[k] ?? "")} onChange={e => set({ ...o, [k]: e.target.value })} /> : <input className="inp" value={String(o[k] ?? "")} onChange={e => set({ ...o, [k]: e.target.value })} />}</div>);
  return (
    <div className="max-w-2xl space-y-10">
      <h1 className="text-4xl">Storefront</h1>
      {msg && <p role="status" className="text-sm text-gold">{msg}</p>}
      <section className="space-y-3"><h2 className="text-2xl">Contact details</h2>
        {f(c, setC, "whatsapp", "WhatsApp number (digits with country code, e.g. 919290127449)")}{f(c, setC, "phone", "Phone")}{f(c, setC, "email", "Email")}{f(c, setC, "address", "Address")}{f(c, setC, "city", "City")}{f(c, setC, "mapsUrl", "Google Maps link (https://)")}
        <button className="btn btn-gold" onClick={() => save("contact", c)}>Save contact details</button></section>
      <section className="space-y-3"><h2 className="text-2xl">Business information</h2>
        {f(b, setB, "name", "Business name")}{f(b, setB, "tagline", "Tagline")}{f(b, setB, "about", "About text", true)}
        <button className="btn btn-gold" onClick={() => save("business", b)}>Save business information</button></section>
      <section className="space-y-3"><h2 className="text-2xl">Home page banners</h2>
        {banners.map((x, i) => (<div key={i} className="space-y-2 border border-gold/20 p-3">
          {f(x, v => setBanners(banners.map((y, j) => j === i ? v : y)), "title", "Title")}{f(x, v => setBanners(banners.map((y, j) => j === i ? v : y)), "subtitle", "Subtitle")}
          <button className="text-sm text-red-300" onClick={() => setBanners(banners.filter((_, j) => j !== i))}>Remove banner</button></div>))}
        {banners.length < 6 && <button className="btn btn-line" onClick={() => setBanners([...banners, { title: "", subtitle: "", link: "" }])}>Add banner</button>}
        <div><button className="btn btn-gold" onClick={() => save("banners", banners.map(x => ({ title: x.title, subtitle: x.subtitle || undefined, link: x.link || undefined })))}>Save banners</button></div></section>
    </div>
  );
}
