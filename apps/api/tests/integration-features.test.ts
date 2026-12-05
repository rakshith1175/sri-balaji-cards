// More real-database checks: categories, images, enquiries, settings, stats, sitemap. Run with:  npm run test:db
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { hash } from "@node-rs/argon2";
import { createApp } from "../src/app.js";
import { prisma } from "../src/db.js";

const app = createApp();
const suite = process.env.RUN_DB_TESTS ? describe : describe.skip;
const H = (n: number) => ({ "X-Forwarded-For": `10.20.0.${n}` });

suite("owner features with a real database", () => {
  const agent = request.agent(app);
  const stamp = Date.now(), email = `feat-${stamp}@example.com`, password = "another long test password";
  let csrf = "", catId = "", prodId = "", slug = "", code = "", img1 = "", img2 = "";
  const post = (p: string, b: object) => agent.post(p).set("X-CSRF-Token", csrf).send(b);
  const put = (p: string, b: object) => agent.put(p).set("X-CSRF-Token", csrf).send(b);
  const del = (p: string) => agent.delete(p).set("X-CSRF-Token", csrf);
  const cloud = (n: string) => ({ url: `https://res.cloudinary.com/democloud/image/upload/v1/sri-balaji-cards/${n}.jpg`, publicId: `sri-balaji-cards/${n}` });

  beforeAll(async () => {
    await prisma.adminUser.create({ data: { email, passwordHash: await hash(password, { memoryCost: 19456, timeCost: 2, parallelism: 1 }) } });
    const r = await agent.post("/api/admin/login").send({ email, password }); csrf = r.body.csrfToken;
  });
  afterAll(async () => {
    await prisma.enquiry.deleteMany({ where: { name: `Feat ${stamp}` } });
    await prisma.product.deleteMany({ where: { name: { contains: `${stamp}` } } });
    await prisma.category.deleteMany({ where: { slug: { contains: `${stamp}` } } });
    await prisma.storeSetting.deleteMany({ where: { key: "contact" } });
    await prisma.auditLog.deleteMany({ where: { admin: { email } } });
    await prisma.adminUser.delete({ where: { email } }).catch(() => {});
    await prisma.$disconnect();
  });

  it("creates, renames and protects categories", async () => {
    const c = await post("/api/admin/categories", { name: `Cat ${stamp}`, slug: `cat-${stamp}` }); expect(c.status).toBe(201); catId = c.body.id;
    expect((await post("/api/admin/categories", { name: `Cat ${stamp}`, slug: `other-${stamp}` })).status).toBe(409); // duplicate name
    expect((await put(`/api/admin/categories/${catId}`, { name: `Cat Renamed ${stamp}` })).body.name).toBe(`Cat Renamed ${stamp}`);
    const list = await agent.get("/api/admin/categories"); expect(list.body.find((x: any) => x.id === catId)._count.products).toBe(0);
  });
  it("adds images only from our Cloudinary folder, reorders and removes them", async () => {
    const p = await post("/api/admin/products", { name: `Imaged ${stamp}`, description: "d", categoryId: catId, pricingMode: "FIXED", priceRupees: 99.5, availability: "IN_STOCK", featured: true, published: true });
    expect(p.status).toBe(201); prodId = p.body.id; slug = p.body.slug; code = p.body.code; expect(p.body.pricePaise).toBe(9950);
    expect((await post(`/api/admin/products/${prodId}/images`, { url: "https://evil.example/x.jpg", publicId: "external" })).status).toBe(400);
    expect((await post(`/api/admin/products/${prodId}/images`, { url: "http://insecure/x.jpg", publicId: "x" })).status).toBe(400);
    img1 = (await post(`/api/admin/products/${prodId}/images`, cloud("one"))).body.id; img2 = (await post(`/api/admin/products/${prodId}/images`, cloud("two"))).body.id;
    expect((await put(`/api/admin/products/${prodId}/images/order`, { ids: [img2, img1] })).status).toBe(200);
    const pub = await request(app).get(`/api/products/${slug}`).set(H(1));
    expect(pub.body.images.map((i: any) => i.url.split("/").pop())).toEqual(["two.jpg", "one.jpg"]);
    expect((await del(`/api/admin/products/${prodId}/images/${img1}`)).status).toBe(200);
    expect((await agent.get(`/api/admin/products/${prodId}`)).body.images).toHaveLength(1);
  });
  it("refuses to delete a category that still has products", async () => { expect((await del(`/api/admin/categories/${catId}`)).status).toBe(409); });
  it("public search, category filter and price sorting work", async () => {
    const q = await request(app).get(`/api/products?q=Imaged ${stamp}`).set(H(2)); expect(q.body.items).toHaveLength(1);
    const c = await request(app).get(`/api/products?category=cat-${stamp}`).set(H(2)); expect(c.body.total).toBe(1);
    const asc = await request(app).get("/api/products?sort=price_asc&limit=100").set(H(2)); const prices = asc.body.items.map((i: any) => i.pricePaise).filter((x: any) => x != null);
    expect([...prices].sort((a, b) => a - b)).toEqual(prices);
    expect((await request(app).get("/api/categories").set(H(2))).body.length).toBeGreaterThan(0);
  });
  it("lists the product in the sitemap", async () => { const r = await request(app).get("/sitemap.xml").set(H(3)); expect(r.status).toBe(200); expect(r.text).toContain(`/cards/${slug}`); });
  it("stores an enquiry, then the owner finds it and marks it contacted", async () => {
    expect((await request(app).post("/api/enquiries").set(H(4)).send({ name: `Feat ${stamp}`, phone: "+91 92901 27449", message: "Need 300 cards", productCode: code })).status).toBe(201);
    const found = await agent.get(`/api/admin/enquiries?q=Feat ${stamp}`); expect(found.body).toHaveLength(1); expect(found.body[0].product.code).toBe(code);
    const id = found.body[0].id;
    expect((await agent.patch(`/api/admin/enquiries/${id}/status`).set("X-CSRF-Token", csrf).send({ status: "CONTACTED" })).body.status).toBe("CONTACTED");
    expect((await agent.get(`/api/admin/enquiries?q=Feat ${stamp}&status=NEW`)).body).toHaveLength(0);
  });
  it("saves storefront settings and serves them publicly", async () => {
    expect((await put("/api/admin/settings/contact", { whatsapp: "abc", city: "Hyderabad" })).status).toBe(400);
    expect((await put("/api/admin/settings/contact", { whatsapp: "919876543210", city: "Hyderabad, Telangana" })).status).toBe(200);
    expect((await request(app).get("/api/settings").set(H(5))).body.contact.whatsapp).toBe("919876543210");
    expect((await put("/api/admin/settings/unknown", {})).status).toBe(404);
  });
  it("shows dashboard numbers", async () => { const s = (await agent.get("/api/admin/stats")).body; expect(s.products).toBeGreaterThan(0); expect(s.recent.length).toBeGreaterThan(0); expect(s.featured.length).toBeGreaterThan(0); });
});
