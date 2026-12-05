import { Router } from "express";
import { prisma } from "../db.js";
import { env } from "../env.js";

export const seoRouter = Router();
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

seoRouter.get("/sitemap.xml", async (_req, res) => {
  const base = env.PUBLIC_SITE_URL.replace(/\/$/, "");
  const [cats, prods] = await Promise.all([
    prisma.category.findMany({ select: { slug: true } }),
    prisma.product.findMany({ where: { published: true }, select: { slug: true, updatedAt: true } }),
  ]);
  const urls = [
    ...["/", "/collections/all", "/about", "/contact"].map(p => ({ loc: p })),
    ...cats.map(c => ({ loc: `/collections/${c.slug}` })),
    ...prods.map(p => ({ loc: `/cards/${p.slug}`, lastmod: p.updatedAt.toISOString().slice(0, 10) })),
  ];
  res.type("application/xml").send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${
    urls.map(u => `  <url><loc>${esc(base + u.loc)}</loc>${"lastmod" in u ? `<lastmod>${u.lastmod}</lastmod>` : ""}</url>`).join("\n")}\n</urlset>`);
});
