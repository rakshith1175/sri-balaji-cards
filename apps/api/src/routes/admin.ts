import { Router } from "express";
import rateLimit from "express-rate-limit";
import { hash, verify } from "@node-rs/argon2";
import { z } from "zod";
import { prisma } from "../db.js";
import { cloudinaryEnabled, destroyImage, isOurImage, uploadSignature } from "../lib/cloudinary.js";
import { audit, COOKIE, cookieOptions, createSession, requireAdmin } from "../auth.js";

export const adminRouter = Router();
const DUMMY_HASH = await hash("not-a-real-password"); // keeps login timing equal when the email is unknown
const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 100) || "item";

// ---------- authentication ----------
const loginLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, skipSuccessfulRequests: true, standardHeaders: "draft-7", legacyHeaders: false,
  message: { error: "Too many login attempts. Try again in 15 minutes." } });
const loginBody = z.object({ email: z.string().email().max(200), password: z.string().min(1).max(200) });

adminRouter.post("/login", loginLimit, async (req, res) => {
  const p = loginBody.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: "Enter your email and password" });
  const email = p.data.email.toLowerCase();
  const user = await prisma.adminUser.findUnique({ where: { email } });
  let ok = false;
  try { ok = await verify(user?.passwordHash ?? DUMMY_HASH, p.data.password); } catch { ok = false; }
  if (!user || !ok) { await audit(req, "login.failure", { meta: { email } }); return res.status(401).json({ error: "Incorrect email or password" }); }
  await prisma.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  const { token, csrf } = await createSession(user.id);
  res.cookie(COOKIE, token, cookieOptions);
  await audit(req, "login.success", { adminId: user.id });
  res.json({ email: user.email, csrfToken: csrf });
});

adminRouter.use(requireAdmin); // everything below needs a valid session

adminRouter.get("/me", (req, res) => res.json({ email: req.admin!.email, csrfToken: req.admin!.csrf }));
adminRouter.post("/logout", async (req, res) => {
  await prisma.session.delete({ where: { id: req.admin!.sessionId } }).catch(() => {});
  await audit(req, "logout");
  res.clearCookie(COOKIE, { path: "/" });
  res.json({ ok: true });
});

// ---------- dashboard ----------
adminRouter.get("/stats", async (_req, res) => {
  const day = 86400000, since = (n: number) => new Date(Date.now() - n * day);
  const [products, categories, enquiries, newEnquiries, last7, last30, featured, recent] = await Promise.all([
    prisma.product.count(), prisma.category.count(), prisma.enquiry.count(), prisma.enquiry.count({ where: { status: "NEW" } }),
    prisma.enquiry.count({ where: { createdAt: { gte: since(7) } } }), prisma.enquiry.count({ where: { createdAt: { gte: since(30) } } }),
    prisma.product.findMany({ where: { featured: true }, select: { code: true, name: true }, take: 12 }),
    prisma.enquiry.findMany({ orderBy: { createdAt: "desc" }, take: 5, include: { product: { select: { name: true } } } }),
  ]);
  res.json({ products, categories, enquiries, newEnquiries, last7, last30, featured, recent });
});

// ---------- categories ----------
const catBody = z.object({ name: z.string().trim().min(2).max(60), slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(60).optional(), sortOrder: z.number().int().min(0).max(1000).optional() });
adminRouter.get("/categories", async (_req, res) =>
  res.json(await prisma.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], include: { _count: { select: { products: true } } } })));
adminRouter.post("/categories", async (req, res) => {
  const p = catBody.safeParse(req.body); if (!p.success) return res.status(400).json({ error: "Check the category details" });
  const c = await prisma.category.create({ data: { name: p.data.name, slug: p.data.slug ?? slugify(p.data.name), sortOrder: p.data.sortOrder ?? 0 } });
  await audit(req, "category.create", { entity: "Category", entityId: c.id }); res.status(201).json(c);
});
adminRouter.put("/categories/:id", async (req, res) => {
  const p = catBody.safeParse(req.body); if (!p.success) return res.status(400).json({ error: "Check the category details" });
  const c = await prisma.category.update({ where: { id: req.params.id }, data: { name: p.data.name, ...(p.data.slug ? { slug: p.data.slug } : {}), ...(p.data.sortOrder !== undefined ? { sortOrder: p.data.sortOrder } : {}) } });
  await audit(req, "category.update", { entity: "Category", entityId: c.id }); res.json(c);
});
adminRouter.delete("/categories/:id", async (req, res) => {
  const n = await prisma.product.count({ where: { categoryId: req.params.id } });
  if (n > 0) return res.status(409).json({ error: `Move or delete its ${n} product(s) first` });
  await prisma.category.delete({ where: { id: req.params.id } });
  await audit(req, "category.delete", { entity: "Category", entityId: req.params.id }); res.json({ ok: true });
});

// ---------- products ----------
const productBody = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(120).optional(),
  code: z.string().trim().min(3).max(30).optional(),
  description: z.string().trim().min(1).max(5000),
  categoryId: z.string().min(1),
  pricingMode: z.enum(["FIXED", "ENQUIRY"]),
  priceRupees: z.number().min(0).max(10_000_000).nullable().optional(),
  availability: z.enum(["IN_STOCK", "MADE_TO_ORDER", "OUT_OF_STOCK"]),
  featured: z.boolean(), published: z.boolean(),
}).refine(b => b.pricingMode === "ENQUIRY" || b.priceRupees != null, { message: "Enter a price, or choose enquiry pricing", path: ["priceRupees"] });
const pInclude = { category: { select: { id: true, name: true, slug: true } }, images: { orderBy: { position: "asc" as const } } };
const nextCode = async () => {
  const last = await prisma.product.findFirst({ where: { code: { startsWith: "SBC-" } }, orderBy: { code: "desc" }, select: { code: true } });
  return `SBC-${String((last ? parseInt(last.code.slice(4), 10) || 0 : 0) + 1).padStart(4, "0")}`;
};
const pData = (b: z.infer<typeof productBody>) => ({ name: b.name, description: b.description, categoryId: b.categoryId, pricingMode: b.pricingMode,
  pricePaise: b.pricingMode === "FIXED" ? Math.round((b.priceRupees ?? 0) * 100) : null, availability: b.availability, featured: b.featured, published: b.published });

adminRouter.get("/products", async (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q.slice(0, 80) : "";
  res.json(await prisma.product.findMany({ include: pInclude, orderBy: { createdAt: "desc" }, take: 500,
    where: q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { code: { contains: q, mode: "insensitive" } }] } : {} }));
});
adminRouter.get("/products/:id", async (req, res) => {
  const p = await prisma.product.findUnique({ where: { id: req.params.id }, include: pInclude });
  p ? res.json(p) : res.status(404).json({ error: "Product not found" });
});
adminRouter.post("/products", async (req, res) => {
  const p = productBody.safeParse(req.body); if (!p.success) return res.status(400).json({ error: "Check the product details", fields: p.error.flatten().fieldErrors });
  const created = await prisma.product.create({ data: { ...pData(p.data), slug: p.data.slug ?? slugify(p.data.name), code: p.data.code ?? await nextCode() }, include: pInclude });
  await audit(req, "product.create", { entity: "Product", entityId: created.id, meta: { code: created.code } }); res.status(201).json(created);
});
adminRouter.put("/products/:id", async (req, res) => {
  const p = productBody.safeParse(req.body); if (!p.success) return res.status(400).json({ error: "Check the product details", fields: p.error.flatten().fieldErrors });
  const u = await prisma.product.update({ where: { id: req.params.id }, data: { ...pData(p.data), ...(p.data.slug ? { slug: p.data.slug } : {}) }, include: pInclude });
  await audit(req, "product.update", { entity: "Product", entityId: u.id }); res.json(u);
});
adminRouter.delete("/products/:id", async (req, res) => {
  const imgs = await prisma.productImage.findMany({ where: { productId: req.params.id }, select: { publicId: true } });
  await prisma.product.delete({ where: { id: req.params.id } }); // image rows cascade; enquiries keep their text
  await Promise.all(imgs.map(i => destroyImage(i.publicId)));
  await audit(req, "product.delete", { entity: "Product", entityId: req.params.id }); res.json({ ok: true });
});

const imageBody = z.object({ url: z.string().url().max(1000).startsWith("https://"), publicId: z.string().max(200).default("external"), alt: z.string().max(200).optional() });
adminRouter.get("/uploads/config", (_req, res) => res.json({ enabled: cloudinaryEnabled() }));
adminRouter.post("/uploads/sign", (_req, res) =>
  cloudinaryEnabled() ? res.json(uploadSignature()) : res.status(503).json({ error: "Image storage is not set up yet" }));

adminRouter.post("/products/:id/images", async (req, res) => {
  const p = imageBody.safeParse(req.body); if (!p.success) return res.status(400).json({ error: "Image link must start with https://" });
  if (cloudinaryEnabled() && !isOurImage(p.data.url, p.data.publicId)) return res.status(400).json({ error: "Images must be uploaded through the upload button" });
  const position = await prisma.productImage.count({ where: { productId: req.params.id } });
  if (position >= 12) return res.status(400).json({ error: "A product can have up to 12 images" });
  const img = await prisma.productImage.create({ data: { productId: req.params.id, position, url: p.data.url, publicId: p.data.publicId, alt: p.data.alt } });
  await audit(req, "product.image.add", { entity: "Product", entityId: req.params.id }); res.status(201).json(img);
});
adminRouter.put("/products/:id/images/order", async (req, res) => {
  const p = z.object({ ids: z.array(z.string()).max(30) }).safeParse(req.body); if (!p.success) return res.status(400).json({ error: "Invalid order" });
  await prisma.$transaction(p.data.ids.map((id, position) => prisma.productImage.updateMany({ where: { id, productId: req.params.id }, data: { position } })));
  await audit(req, "product.image.reorder", { entity: "Product", entityId: req.params.id }); res.json({ ok: true });
});
adminRouter.delete("/products/:id/images/:imageId", async (req, res) => {
  const img = await prisma.productImage.findFirst({ where: { id: req.params.imageId, productId: req.params.id } });
  if (img) { await prisma.productImage.delete({ where: { id: img.id } }); await destroyImage(img.publicId); }
  await audit(req, "product.image.delete", { entity: "Product", entityId: req.params.id }); res.json({ ok: true });
});

// ---------- enquiries ----------
adminRouter.get("/enquiries", async (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q.slice(0, 80) : "";
  const status = z.enum(["NEW", "CONTACTED", "COMPLETED"]).safeParse(req.query.status);
  res.json(await prisma.enquiry.findMany({ orderBy: { createdAt: "desc" }, take: 300, include: { product: { select: { code: true, name: true } } },
    where: { ...(status.success ? { status: status.data } : {}), ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { phone: { contains: q } }, { message: { contains: q, mode: "insensitive" } }] } : {}) } }));
});
adminRouter.patch("/enquiries/:id/status", async (req, res) => {
  const p = z.object({ status: z.enum(["NEW", "CONTACTED", "COMPLETED"]) }).safeParse(req.body); if (!p.success) return res.status(400).json({ error: "Invalid status" });
  const e = await prisma.enquiry.update({ where: { id: req.params.id }, data: { status: p.data.status } });
  await audit(req, "enquiry.status", { entity: "Enquiry", entityId: e.id, meta: { status: e.status } }); res.json(e);
});

// ---------- storefront settings ----------
const url = z.string().url().max(500).startsWith("https://");
const settingSchemas = {
  contact: z.object({ whatsapp: z.string().regex(/^\d{10,15}$/, "Digits only, with country code"), phone: z.string().max(30).optional(), email: z.string().email().max(120).optional().or(z.literal("")),
    address: z.string().max(300).optional(), city: z.string().max(100), mapsUrl: url.optional().or(z.literal("")) }),
  business: z.object({ name: z.string().min(2).max(80), tagline: z.string().max(200), about: z.string().max(3000).optional() }),
  banners: z.array(z.object({ title: z.string().min(1).max(120), subtitle: z.string().max(240).optional(), imageUrl: url.optional().or(z.literal("")), link: z.string().max(300).optional() })).max(6),
} as const;
adminRouter.get("/settings", async (_req, res) => {
  const rows = await prisma.storeSetting.findMany();
  res.json(Object.fromEntries(rows.map(r => [r.key, r.value])));
});
adminRouter.put("/settings/:key", async (req, res) => {
  const key = req.params.key as keyof typeof settingSchemas;
  const schema = settingSchemas[key]; if (!schema) return res.status(404).json({ error: "Unknown setting" });
  const p = schema.safeParse(req.body); if (!p.success) return res.status(400).json({ error: "Check the details", fields: p.error.flatten() });
  await prisma.storeSetting.upsert({ where: { key }, update: { value: p.data }, create: { key, value: p.data } });
  await audit(req, "settings.update", { entity: "StoreSetting", entityId: key }); res.json({ ok: true });
});
