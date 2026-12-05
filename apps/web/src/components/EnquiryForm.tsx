import { FormEvent, useState } from "react";
import { sendEnquiry } from "../lib/store";

export default function EnquiryForm({ productCode, productName }: { productCode?: string; productName?: string }) {
  const [f, setF] = useState({ name: "", phone: "", message: productName ? `I am interested in ${productName}.` : "", website: "" });
  const [state, setState] = useState<"idle" | "busy" | "done">("idle"), [err, setErr] = useState("");
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setState("busy"); setErr("");
    try { await sendEnquiry({ ...f, productCode }); setState("done"); } catch (x) { setErr((x as Error).message); setState("idle"); }
  };
  if (state === "done") return <p role="status" className="border border-gold/30 p-5">Thank you. We have your enquiry and will call you soon.</p>;
  return (
    <form onSubmit={submit} className="space-y-3 border border-gold/20 p-5">
      <h2 className="text-2xl">Send an enquiry</h2>
      <div><label className="lbl" htmlFor="en">Your name</label><input id="en" className="inp" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} required minLength={2} maxLength={80} autoComplete="name" /></div>
      <div><label className="lbl" htmlFor="ep">Phone number</label><input id="ep" className="inp" type="tel" value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} required autoComplete="tel" /></div>
      <div><label className="lbl" htmlFor="em">Message</label><textarea id="em" className="inp" rows={3} value={f.message} onChange={e => setF({ ...f, message: e.target.value })} required maxLength={1000} /></div>
      <input tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px]" name="website" value={f.website} onChange={e => setF({ ...f, website: e.target.value })} />
      {err && <p role="alert" className="text-sm text-red-300">{err}</p>}
      <button className="btn btn-gold" disabled={state === "busy"}>{state === "busy" ? "Sending…" : "Send enquiry"}</button>
    </form>
  );
}
