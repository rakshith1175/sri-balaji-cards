import { createContext, ReactNode, useContext, useEffect, useState } from "react";

export interface Img { url: string; alt: string | null }
export interface Product { code: string; slug: string; name: string; description: string; category: { slug: string; name: string };
  pricing: "FIXED" | "ENQUIRY"; pricePaise: number | null; availability: "IN_STOCK" | "MADE_TO_ORDER" | "OUT_OF_STOCK"; featured: boolean; images: Img[] }
export interface Category { slug: string; name: string }
export interface Settings { contact: { whatsapp: string; phone?: string; email?: string; address?: string; city: string; mapsUrl?: string };
  business: { name: string; tagline: string; about?: string }; banners: { title: string; subtitle?: string; link?: string }[] }

const BASE = import.meta.env.VITE_API_URL ?? "";
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
// A free-tier server can take up to a minute to wake up, so retry reads a few times before giving up.
export async function get<T>(path: string): Promise<T> {
  const waits = [2000, 4000, 8000, 15000];
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(`${BASE}/api${path}`);
      if (r.status === 404) throw new Error("not-found");
      if (r.ok) return r.json();
      if (![502, 503, 504].includes(r.status)) throw new Error("Could not load this page. Please try again.");
    } catch (e) {
      if ((e as Error).message === "not-found" || (e as Error).message.startsWith("Could not")) throw e;
    }
    if (i >= waits.length) throw new Error("The server is taking longer than usual. Please try again in a minute, or message us on WhatsApp.");
    await sleep(waits[i]);
  }
}
export function useGet<T>(path: string) {
  const [st, setSt] = useState<{ data?: T; error?: string; loading: boolean }>({ loading: true });
  useEffect(() => {
    let live = true; setSt(s => ({ data: s.data, loading: true }));
    get<T>(path).then(data => live && setSt({ data, loading: false })).catch(e => live && setSt({ error: e.message, loading: false }));
    return () => { live = false; };
  }, [path]);
  return st;
}
export async function sendEnquiry(body: object) {
  const r = await fetch(`${BASE}/api/enquiries`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(((await r.json().catch(() => ({}))) as { error?: string }).error ?? "Could not send. Please use WhatsApp instead.");
}

const DEFAULT: Settings = { contact: { whatsapp: "919290127449", city: "Hyderabad, Telangana" }, business: { name: "Sri Balaji Cards", tagline: "Invitation cards for weddings and family occasions" }, banners: [] };
const Ctx = createContext<Settings>(DEFAULT);
export function SettingsProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState(DEFAULT);
  useEffect(() => { get<Settings>("/settings").then(x => setS({ ...DEFAULT, ...x, contact: { ...DEFAULT.contact, ...x.contact } })).catch(() => {}); }, []);
  return <Ctx.Provider value={s}>{children}</Ctx.Provider>;
}
export const useSettings = () => useContext(Ctx);

export function usePageMeta(title: string, description: string, image?: string) {
  useEffect(() => {
    document.title = title;
    const meta = (key: "name" | "property", val: string, content: string) => {
      let m = document.head.querySelector<HTMLMetaElement>(`meta[${key}="${val}"]`);
      if (!m) { m = document.createElement("meta"); m.setAttribute(key, val); document.head.appendChild(m); }
      m.content = content;
    };
    meta("name", "description", description); meta("property", "og:title", title); meta("property", "og:description", description); meta("property", "og:url", window.location.href);
    if (image) meta("property", "og:image", image);
    let c = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!c) { c = document.createElement("link"); c.rel = "canonical"; document.head.appendChild(c); }
    c.href = window.location.origin + window.location.pathname;
  }, [title, description, image]);
}

// Structured data for search engines. "<" is escaped so product text can never break out of the script tag.
export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
