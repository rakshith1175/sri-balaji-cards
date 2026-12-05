import { useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { generalLink } from "../lib/whatsapp";
import { useSettings } from "../lib/store";

const links = [
  { to: "/collections/all", label: "All cards" },
  { to: "/collections/wedding", label: "Wedding" },
  { to: "/collections/premium", label: "Premium" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
];

export default function Layout() {
  const [open, setOpen] = useState(false);
  const { contact, business } = useSettings();
  const wa = generalLink(contact.whatsapp);
  const shown = `+${contact.whatsapp.slice(0, 2)} ${contact.whatsapp.slice(2, 7)} ${contact.whatsapp.slice(7)}`;
  useLocation(); // re-render on navigation
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-gold/20 bg-ink/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Link to="/" className="font-serif text-2xl gold-text" onClick={() => setOpen(false)}>Sri Balaji Cards</Link>
          <nav className="hidden gap-8 text-sm md:flex" aria-label="Main">
            {links.map(l => <NavLink key={l.to} to={l.to} className={({ isActive }) => isActive ? "text-gold" : "text-ivory/80 hover:text-gold"}>{l.label}</NavLink>)}
          </nav>
          <a href={wa} className="btn btn-gold hidden md:inline-flex" target="_blank" rel="noopener noreferrer">WhatsApp us</a>
          <button className="md:hidden p-2" aria-expanded={open} aria-label="Menu" onClick={() => setOpen(!open)}>{open ? "Close" : "Menu"}</button>
        </div>
        {open && (
          <nav className="flex flex-col gap-4 border-t border-gold/20 px-5 py-5 md:hidden" aria-label="Mobile">
            {links.map(l => <NavLink key={l.to} to={l.to} onClick={() => setOpen(false)}>{l.label}</NavLink>)}
            <a href={wa} className="btn btn-gold" target="_blank" rel="noopener noreferrer">WhatsApp us</a>
          </nav>
        )}
      </header>
      <main><Outlet /></main>
      <footer className="mt-24 border-t border-gold/20 bg-char">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 md:grid-cols-3">
          <div><p className="font-serif text-2xl gold-text">Sri Balaji Cards</p><p className="mt-3 text-sm text-ivory/70">{business.tagline}</p></div>
          <div className="text-sm text-ivory/70"><p className="mb-3 font-semibold text-ivory">Browse</p>
            <ul className="space-y-2"><li><Link to="/collections/all">All cards</Link></li><li><Link to="/collections/traditional">Traditional</Link></li><li><Link to="/collections/special">Special occasions</Link></li></ul></div>
          <div className="text-sm text-ivory/70"><p className="mb-3 font-semibold text-ivory">Talk to us</p>
            <ul className="space-y-2"><li><a href={wa} target="_blank" rel="noopener noreferrer">WhatsApp {shown}</a></li><li><Link to="/privacy">Privacy policy</Link></li><li><Link to="/terms">Terms and conditions</Link></li></ul></div>
        </div>
      </footer>
    </>
  );
}
