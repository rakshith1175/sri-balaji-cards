// Sample catalogue so the site has something to show. Safe to run more than once.
import { PrismaClient, Availability, PricingMode } from "@prisma/client";
const prisma = new PrismaClient();
const cats = [["wedding","Wedding Cards"],["engagement","Engagement Cards"],["reception","Reception Cards"],["traditional","Traditional Cards"],["premium","Premium Collection"],["special","Special Occasions"]];
type P = [string, string, string, string, number | null, Availability, boolean, string];
const F = PricingMode.FIXED, E = PricingMode.ENQUIRY;
const prods: P[] = [
  ["SBC-0001","royal-gold-scroll","Royal Gold Scroll","premium",null,"MADE_TO_ORDER",true,"Scroll-style invitation with gold foil lettering on heavy ivory stock, tied with a silk cord."],
  ["SBC-0002","ivory-lotus-wedding","Ivory Lotus Wedding Card","wedding",6500,"IN_STOCK",true,"Two-fold wedding card with a lotus emboss on the cover and a plain inner panel."],
  ["SBC-0003","temple-arch-traditional","Temple Arch Traditional","traditional",3500,"IN_STOCK",true,"Traditional card with a temple-arch border in red and gold, with room for blessings."],
  ["SBC-0004","pearl-engagement","Pearl Engagement Card","engagement",4500,"MADE_TO_ORDER",false,"Pearl-white single-sheet card with a gold edge."],
  ["SBC-0005","midnight-reception","Midnight Reception Card","reception",null,"MADE_TO_ORDER",true,"Charcoal card with champagne-gold type for an evening reception."],
  ["SBC-0006","peacock-box-invite","Peacock Box Invitation","premium",null,"MADE_TO_ORDER",false,"Boxed invitation set with a peacock motif and a small gift pocket."],
  ["SBC-0007","housewarming-simple","Housewarming Card","special",1800,"IN_STOCK",false,"Simple one-fold card for a housewarming with a kalash illustration."],
  ["SBC-0008","classic-red-gold","Classic Red and Gold","wedding",5000,"OUT_OF_STOCK",false,"Classic red cover with gold border and an ivory inner page."],
];
async function main() {
  for (const [i, [slug, name]] of cats.entries())
    await prisma.category.upsert({ where: { slug }, update: { name }, create: { slug, name, sortOrder: i } });
  for (const [code, slug, name, cat, price, availability, featured, description] of prods) {
    const category = await prisma.category.findUniqueOrThrow({ where: { slug: cat } });
    const data = { code, slug, name, description, categoryId: category.id, pricingMode: price ? F : E, pricePaise: price, availability, featured };
    await prisma.product.upsert({ where: { code }, update: data, create: data });
  }
  console.log("Seeded", cats.length, "categories and", prods.length, "products");
}
main().finally(() => prisma.$disconnect());
