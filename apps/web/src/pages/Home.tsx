import { Link } from "react-router-dom";
import InviteExperience from "../components/InviteExperience";
import ProductCard from "../components/ProductCard";
import { generalLink } from "../lib/whatsapp";
import { Category, Product, useGet, usePageMeta, useSettings } from "../lib/store";

const blurb: Record<string, string> = {
  wedding: "Cards for the main ceremony, made to sit well in the hand.", engagement: "Soft, celebratory designs for the engagement day.",
  reception: "Evening-ready cards for the reception.", traditional: "Classic motifs and layouts families have trusted for generations.",
  premium: "Foil, embossing and heavy stock for a statement invitation.", special: "Housewarming, naming ceremony, birthday and more." };

export default function Home() {
  usePageMeta("Sri Balaji Cards | Wedding and Occasion Invitations, Hyderabad", "Premium wedding, engagement, reception and traditional invitation cards from Sri Balaji Cards, Hyderabad. Enquire on WhatsApp.");
  const { contact, banners } = useSettings();
  const feat = useGet<{ items: Product[] }>("/products?featured=true&limit=8"), cats = useGet<Category[]>("/categories");
  return (
    <>
      <section className="mx-auto grid min-h-[80vh] max-w-6xl items-center gap-12 px-5 py-16 md:grid-cols-2">
        <div>
          {banners[0] && <p className="mb-4 inline-block border border-gold/40 px-3 py-1 text-sm text-gold">{banners[0].title}{banners[0].subtitle ? `: ${banners[0].subtitle}` : ""}</p>}
          <h1 className="text-5xl leading-tight md:text-7xl">The invitation is the first thing your guests hold.</h1>
          <p className="mt-6 max-w-md text-lg text-ivory/75">Wedding, engagement and reception cards, printed and finished in Hyderabad. Pick a design, then talk to us on WhatsApp.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/collections/all" className="btn btn-gold">Browse cards</Link>
            <a href={generalLink(contact.whatsapp)} target="_blank" rel="noopener noreferrer" className="btn btn-line">Chat on WhatsApp</a>
          </div>
        </div>
        <InviteExperience />
      </section>
      <section className="mx-auto max-w-6xl px-5">
        <h2 className="text-3xl md:text-4xl">Featured cards</h2>
        {feat.loading && !feat.data ? <p className="mt-8 text-ivory/60">Loading cards…</p> : feat.error ? <p role="alert" className="mt-8 text-red-300">{feat.error}</p> :
          !feat.data?.items.length ? <p className="mt-8 text-ivory/70">New designs are on the way. <Link to="/contact" className="text-gold underline">Contact us</Link> to see what we have.</p> :
          <div className="mt-8 grid grid-cols-2 gap-6 md:grid-cols-4">{feat.data.items.map(p => <ProductCard key={p.code} p={p} />)}</div>}
      </section>
      <section className="mx-auto mt-24 max-w-6xl px-5">
        <h2 className="text-3xl md:text-4xl">Find a card by occasion</h2>
        <div className="mt-8 grid gap-px bg-gold/20 md:grid-cols-3">
          {(cats.data ?? []).map(c => (
            <Link key={c.slug} to={`/collections/${c.slug}`} className="bg-ink p-6 transition-colors hover:bg-char">
              <h3 className="text-2xl">{c.name}</h3>{blurb[c.slug] && <p className="mt-2 text-sm text-ivory/65">{blurb[c.slug]}</p>}
            </Link>))}
        </div>
      </section>
    </>
  );
}
