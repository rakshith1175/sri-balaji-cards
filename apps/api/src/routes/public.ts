import { Router } from "express";
import rateLimit from "express-rate-limit";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../db.js";

export const publicRouter = Router();

const include = {
  category: { select: { slug: true, name: true } },
  images: { orderBy: { position: "asc" as const }, select: { url: true, alt: true } },
} satisfies Prisma.ProductInclude;
type Row = Prisma.ProductGetPayload<{ include: typeof include }>;
const dto = (p: Row) => ({
  code: p.code, slug: p.slug, name: p.name, description: p.description, category: p.category,
  pricing: p.pricingMode, pricePaise: p.pricePaise, availability: p.availability, featured: p.featured, images: p.images,
});

// Cheap check for the host (no database), so a brief database hiccup does not restart the API.
publicRouter.get("/live", (_req, res) => res.json({ ok: true }));

// Full check (includes the database) for uptime monitors.
publicRouter.get("/health", async (_req, res) => {
  try { await prisma.$queryRaw`SELECT 1`; res.json({ ok: true, db: "up" }); }
  catch { res.status(503).json({ ok: false, db: "down" }); }
});

publicRouter.get("/categories", async (_req, res) => {
  const rows = await prisma.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { slug: true, name: true } });
  res.json(rows);
});

const listQuery = z.object({
  category: z.string().max(60).optional(),
  q: z.string().max(80).optional(),
  featured: z.enum(["true", "false"]).optional(),
  sort: z.enum(["featured", "name", "price_asc", "price_desc", "newest"]).default("featured"),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});
const orders: Record<string, Prisma.ProductOrderByWithRelationInput[]> = {
  featured: [{ featured: "desc" }, { createdAt: "desc" }],
  name: [{ name: "asc" }],
  price_asc: [{ pricePaise: { sort: "asc", nulls: "last" } }],
  price_desc: [{ pricePaise: { sort: "desc", nulls: "last" } }],
  newest: [{ createdAt: "desc" }],
};

publicRouter.get("/products", async (req, res) => {
  const parsed = listQuery.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ error: "Invalid query" });
  const { category, q, featured, sort, limit, offset } = parsed.data;
  const where: Prisma.ProductWhereInput = {
    published: true,
    ...(category && category !== "all" ? { category: { slug: category } } : {}),
    ...(featured ? { featured: featured === "true" } : {}),
    ...(q ? { OR: [
      { name: { contains: q, mode: "insensitive" } }, { code: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } } ] } : {}),
  };
  const [total, rows] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({ where, include, orderBy: orders[sort], take: limit, skip: offset }),
  ]);
  res.json({ total, items: rows.map(dto) });
});

publicRouter.get("/products/:slug", async (req, res) => {
  const p = await prisma.product.findFirst({ where: { slug: req.params.slug, published: true }, include });
  if (!p) return res.status(404).json({ error: "Product not found" });
  const related = await prisma.product.findMany({
    where: { published: true, categoryId: p.categoryId, NOT: { id: p.id } }, include, take: 4, orderBy: { featured: "desc" } });
  res.json({ ...dto(p), related: related.map(dto) });
});

const enquiryBody = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(/^\+?[\d\s-]{8,16}$/, "Enter a valid phone number"),
  message: z.string().trim().min(1).max(1000),
  productCode: z.string().max(40).optional(),
  website: z.string().max(0).optional(), // honeypot: real people leave this empty
});
const enquiryLimit = rateLimit({ windowMs: 60 * 60 * 1000, limit: 5, standardHeaders: "draft-7", legacyHeaders: false,
  message: { error: "Too many enquiries. Please try again later or use WhatsApp." } });

publicRouter.post("/enquiries", enquiryLimit, async (req, res) => {
  const parsed = enquiryBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Please check your details", fields: parsed.error.flatten().fieldErrors });
  const { name, phone, message, productCode } = parsed.data;
  const product = productCode ? await prisma.product.findUnique({ where: { code: productCode }, select: { id: true } }) : null;
  await prisma.enquiry.create({ data: { name, phone, message, productId: product?.id } });
  res.status(201).json({ ok: true });
});

const defaults = {
  contact: { whatsapp: "919290127449", city: "Hyderabad, Telangana" },
  business: { name: "Sri Balaji Cards", tagline: "Invitation cards for weddings and family occasions" },
  banners: [] as unknown[],
};
publicRouter.get("/settings", async (_req, res) => {
  const rows = await prisma.storeSetting.findMany({ where: { key: { in: Object.keys(defaults) } } });
  const out: Record<string, unknown> = { ...defaults };
  for (const r of rows) out[r.key] = r.value;
  res.json(out);
});
