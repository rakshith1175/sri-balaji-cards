// TEMPORARY SAMPLE DATA. Replaced by the real API (PostgreSQL) in Stage 4.
export type Pricing = "FIXED" | "ENQUIRY";
export type Availability = "IN_STOCK" | "MADE_TO_ORDER" | "OUT_OF_STOCK";
export interface Category { slug: string; name: string; blurb: string }
export interface Product {
  code: string; slug: string; name: string; description: string; category: string;
  pricing: Pricing; pricePaise?: number; availability: Availability; featured: boolean;
  tones: [string, string][]; // placeholder art until real photos are uploaded
}
export const categories: Category[] = [
  { slug: "wedding", name: "Wedding Cards", blurb: "Cards for the main ceremony, made to sit well in the hand." },
  { slug: "engagement", name: "Engagement Cards", blurb: "Soft, celebratory designs for the engagement day." },
  { slug: "reception", name: "Reception Cards", blurb: "Evening-ready cards for the reception." },
  { slug: "traditional", name: "Traditional Cards", blurb: "Classic motifs and layouts families have trusted for generations." },
  { slug: "premium", name: "Premium Collection", blurb: "Foil, embossing and heavy stock for a statement invitation." },
  { slug: "special", name: "Special Occasions", blurb: "Housewarming, naming ceremony, birthday and more." },
];
const t = (a: string, b: string): [string, string] => [a, b];
export const products: Product[] = [
  { code: "SBC-0001", slug: "royal-gold-scroll", name: "Royal Gold Scroll", category: "premium", pricing: "ENQUIRY", availability: "MADE_TO_ORDER", featured: true,
    description: "A scroll-style invitation with gold foil lettering on heavy ivory stock, tied with a silk cord.", tones: [t("#2a2418","#0c0b0a"), t("#e4d9bd","#c9a96e"), t("#1a1918","#2a2418")] },
  { code: "SBC-0002", slug: "ivory-lotus-wedding", name: "Ivory Lotus Wedding Card", category: "wedding", pricing: "FIXED", pricePaise: 6500, availability: "IN_STOCK", featured: true,
    description: "A two-fold wedding card with a lotus emboss on the cover and a plain inner panel for your text.", tones: [t("#f3eee3","#d8c9a3"), t("#e4d9bd","#b99a5b"), t("#1a1918","#3a352c")] },
  { code: "SBC-0003", slug: "temple-arch-traditional", name: "Temple Arch Traditional", category: "traditional", pricing: "FIXED", pricePaise: 3500, availability: "IN_STOCK", featured: true,
    description: "A traditional card with a temple-arch border in red and gold, with room for blessings in Telugu or English.", tones: [t("#5a1414","#240808"), t("#c9a96e","#8c7344"), t("#f3eee3","#d8c9a3")] },
  { code: "SBC-0004", slug: "pearl-engagement", name: "Pearl Engagement Card", category: "engagement", pricing: "FIXED", pricePaise: 4500, availability: "MADE_TO_ORDER", featured: false,
    description: "A pearl-white single-sheet card with a gold edge, suited to an engagement ceremony.", tones: [t("#f3eee3","#cfc7b4"), t("#c9a96e","#8c7344"), t("#2a2418","#0c0b0a")] },
  { code: "SBC-0005", slug: "midnight-reception", name: "Midnight Reception Card", category: "reception", pricing: "ENQUIRY", availability: "MADE_TO_ORDER", featured: true,
    description: "A charcoal card with champagne-gold type for an evening reception.", tones: [t("#1a1918","#050505"), t("#c9a96e","#6b5a38"), t("#f3eee3","#d8c9a3")] },
  { code: "SBC-0006", slug: "peacock-box-invite", name: "Peacock Box Invitation", category: "premium", pricing: "ENQUIRY", availability: "MADE_TO_ORDER", featured: false,
    description: "A boxed invitation set with a peacock motif, an inner card and a small gift pocket.", tones: [t("#0f3b3a","#061c1c"), t("#c9a96e","#8c7344"), t("#f3eee3","#d8c9a3")] },
  { code: "SBC-0007", slug: "housewarming-simple", name: "Housewarming Card", category: "special", pricing: "FIXED", pricePaise: 1800, availability: "IN_STOCK", featured: false,
    description: "A simple one-fold card for a housewarming (gruhapravesam) with a kalash illustration.", tones: [t("#f3eee3","#d8c9a3"), t("#b99a5b","#6b5a38"), t("#1a1918","#3a352c")] },
  { code: "SBC-0008", slug: "classic-red-gold", name: "Classic Red and Gold", category: "wedding", pricing: "FIXED", pricePaise: 5000, availability: "OUT_OF_STOCK", featured: false,
    description: "A classic red cover with gold border and an ivory inner page.", tones: [t("#6b1a1a","#2a0a0a"), t("#c9a96e","#8c7344"), t("#f3eee3","#d8c9a3")] },
];
export const inr = (paise: number) => "₹" + (paise / 100).toLocaleString("en-IN");
export const availabilityLabel: Record<Availability, string> = { IN_STOCK: "In stock", MADE_TO_ORDER: "Made to order", OUT_OF_STOCK: "Out of stock" };
