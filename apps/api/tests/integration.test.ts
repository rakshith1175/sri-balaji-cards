// Full flow against a REAL test database. Run with:  npm run test:db   (needs .env.test, see .env.test.example)
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { hash } from "@node-rs/argon2";
import { createApp } from "../src/app.js";
import { prisma } from "../src/db.js";

const app = createApp();
const suite = process.env.RUN_DB_TESTS ? describe : describe.skip;

suite("owner flow with a real database", () => {
  const agent = request.agent(app);
  const stamp = Date.now(), email = `test-${stamp}@example.com`, password = "correct horse battery staple";
  let csrf = "", categoryId = "", productId = "", slug = "", code = "";

  beforeAll(async () => {
    await prisma.adminUser.create({ data: { email, passwordHash: await hash(password, { memoryCost: 19456, timeCost: 2, parallelism: 1 }) } });
    categoryId = (await prisma.category.create({ data: { name: `Test ${stamp}`, slug: `test-${stamp}` } })).id;
  });
  afterAll(async () => {
    await prisma.enquiry.deleteMany({ where: { name: `Tester ${stamp}` } });
    await prisma.product.deleteMany({ where: { categoryId } });
    await prisma.category.delete({ where: { id: categoryId } }).catch(() => {});
    await prisma.auditLog.deleteMany({ where: { admin: { email } } });
    await prisma.adminUser.delete({ where: { email } }).catch(() => {});
    await prisma.$disconnect();
  });

  it("database is reachable", async () => { expect((await request(app).get("/api/health")).body.db).toBe("up"); });
  it("rejects a wrong password", async () => { expect((await agent.post("/api/admin/login").send({ email, password: "wrong-password-123" })).status).toBe(401); });
  it("rejects a forged session cookie", async () => { expect((await request(app).get("/api/admin/me").set("Cookie", "sbc_session=forged")).status).toBe(401); });
  it("signs in and sets an HTTP-only cookie", async () => {
    const r = await agent.post("/api/admin/login").send({ email, password });
    expect(r.status).toBe(200); csrf = r.body.csrfToken; expect(csrf).toBeTruthy();
    expect(String(r.headers["set-cookie"])).toMatch(/HttpOnly/i);
  });
  it("blocks changes without the CSRF token", async () => { expect((await agent.post("/api/admin/categories").send({ name: "Nope" })).status).toBe(403); });
  it("adds a product", async () => {
    const r = await agent.post("/api/admin/products").set("X-CSRF-Token", csrf).send({ name: `Test Card ${stamp}`, description: "Test", categoryId, pricingMode: "FIXED", priceRupees: 55, availability: "IN_STOCK", featured: false, published: true });
    expect(r.status).toBe(201); productId = r.body.id; slug = r.body.slug; code = r.body.code; expect(r.body.pricePaise).toBe(5500);
  });
  it("shows the product on the public site", async () => { expect((await request(app).get(`/api/products/${slug}`)).body.name).toBe(`Test Card ${stamp}`); });
  it("edits the product", async () => {
    const r = await agent.put(`/api/admin/products/${productId}`).set("X-CSRF-Token", csrf).send({ name: `Edited ${stamp}`, description: "Test", categoryId, pricingMode: "ENQUIRY", availability: "MADE_TO_ORDER", featured: true, published: true });
    expect(r.status).toBe(200); expect(r.body.pricePaise).toBeNull();
  });
  it("stores an enquiry", async () => {
    const r = await request(app).post("/api/enquiries").set("X-Forwarded-For", "10.9.9.9").send({ name: `Tester ${stamp}`, phone: "9290127449", message: "Hello", productCode: code });
    expect(r.status).toBe(201); expect(await prisma.enquiry.count({ where: { name: `Tester ${stamp}` } })).toBe(1);
  });
  it("hides an unpublished product from the public", async () => {
    await agent.put(`/api/admin/products/${productId}`).set("X-CSRF-Token", csrf).send({ name: "Hidden", description: "Test", categoryId, pricingMode: "ENQUIRY", availability: "IN_STOCK", featured: false, published: false });
    expect((await request(app).get(`/api/products/${slug}`)).status).toBe(404);
  });
  it("deletes the product", async () => {
    expect((await agent.delete(`/api/admin/products/${productId}`).set("X-CSRF-Token", csrf)).status).toBe(200);
    expect((await request(app).get(`/api/products/${slug}`)).status).toBe(404);
  });
  it("records admin actions in the audit log", async () => { expect(await prisma.auditLog.count({ where: { admin: { email }, action: "product.create" } })).toBe(1); });
  it("signs out and the old session stops working", async () => {
    expect((await agent.post("/api/admin/logout").set("X-CSRF-Token", csrf)).status).toBe(200);
    expect((await agent.get("/api/admin/me")).status).toBe(401);
  });
});
