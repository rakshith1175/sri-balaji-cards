import { FormEvent, useEffect, useState } from "react";
import { NavLink, Navigate, Route, Routes } from "react-router-dom";
import { api, errText, setCsrf } from "./api";
import Dashboard from "./Dashboard";
import Products from "./Products";
import Categories from "./Categories";
import Enquiries from "./Enquiries";
import Settings from "./Settings";

type Me = { email: string; csrfToken: string };

function Login({ onDone }: { onDone: (m: Me) => void }) {
  const [email, setEmail] = useState(""), [password, setPassword] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr("");
    try { onDone(await api<Me>("/admin/login", "POST", { email, password })); } catch (x) { setErr(errText(x)); } finally { setBusy(false); }
  };
  return (
    <div className="flex min-h-screen items-center justify-center px-5">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 border border-gold/30 bg-char p-8">
        <h1 className="text-3xl gold-text">Owner sign in</h1>
        <div><label className="lbl" htmlFor="e">Email</label><input id="e" className="inp" type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} required /></div>
        <div><label className="lbl" htmlFor="p">Password</label><input id="p" className="inp" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required /></div>
        {err && <p role="alert" className="text-sm text-red-300">{err}</p>}
        <button className="btn btn-gold w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      </form>
    </div>
  );
}

const nav = [["dashboard", "Dashboard"], ["products", "Products"], ["categories", "Categories"], ["enquiries", "Enquiries"], ["settings", "Storefront"]];

export default function AdminApp() {
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  useEffect(() => {
    const m = document.createElement("meta"); m.name = "robots"; m.content = "noindex, nofollow"; document.head.appendChild(m);
    api<Me>("/admin/me").then(r => { setCsrf(r.csrfToken); setMe(r); }).catch(() => setMe(null));
    return () => { m.remove(); };
  }, []);
  if (me === undefined) return <p className="p-8">Loading…</p>;
  if (!me) return <Login onDone={r => { setCsrf(r.csrfToken); setMe(r); }} />;
  const logout = async () => { await api("/admin/logout", "POST").catch(() => {}); setMe(null); };
  return (
    <div className="min-h-screen md:flex">
      <aside className="border-b border-gold/20 bg-char p-4 md:min-h-screen md:w-56 md:border-b-0 md:border-r">
        <p className="font-serif text-xl gold-text">Sri Balaji Cards</p><p className="mb-4 truncate text-xs text-ivory/60">{me.email}</p>
        <nav className="flex gap-3 overflow-x-auto md:flex-col" aria-label="Admin">
          {nav.map(([to, label]) => <NavLink key={to} to={`/admin/${to}`} className={({ isActive }) => `whitespace-nowrap text-sm ${isActive ? "text-gold" : "text-ivory/80 hover:text-gold"}`}>{label}</NavLink>)}
          <a href="/" target="_blank" rel="noopener noreferrer" className="text-sm text-ivory/80 hover:text-gold">View website</a>
          <button onClick={logout} className="text-left text-sm text-ivory/80 hover:text-gold">Sign out</button>
        </nav>
      </aside>
      <main className="min-w-0 flex-1 p-5 md:p-8">
        <Routes>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} /><Route path="products" element={<Products />} />
          <Route path="categories" element={<Categories />} /><Route path="enquiries" element={<Enquiries />} /><Route path="settings" element={<Settings />} />
        </Routes>
      </main>
    </div>
  );
}
