// These tests need no database: they prove the API refuses bad or unauthenticated requests before touching data.
import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { isOurImage, uploadSignature } from "../src/lib/cloudinary.js";

const app = createApp();
const ip = (n: number) => ["X-Forwarded-For", `10.0.0.${n}`] as const;

const adminRoutes: [string, string][] = [
  ["get", "/api/admin/me"], ["post", "/api/admin/logout"], ["get", "/api/admin/stats"],
  ["get", "/api/admin/products"], ["post", "/api/admin/products"], ["get", "/api/admin/products/x"], ["put", "/api/admin/products/x"], ["delete", "/api/admin/products/x"],
  ["post", "/api/admin/products/x/images"], ["put", "/api/admin/products/x/images/order"], ["delete", "/api/admin/products/x/images/y"],
  ["get", "/api/admin/categories"], ["post", "/api/admin/categories"], ["put", "/api/admin/categories/x"], ["delete", "/api/admin/categories/x"],
  ["get", "/api/admin/enquiries"], ["patch", "/api/admin/enquiries/x/status"],
  ["get", "/api/admin/settings"], ["put", "/api/admin/settings/contact"], ["get", "/api/admin/uploads/config"], ["post", "/api/admin/uploads/sign"],
];

describe("admin API requires a session", () => {
  it.each(adminRoutes)("%s %s is rejected with 401 when not signed in", async (method, path) => {
    const res = await (request(app) as any)[method](path).set(...ip(1)).send({});
    expect(res.status).toBe(401);
  });
});

describe("input validation", () => {
  it("rejects an empty login", async () => { expect((await request(app).post("/api/admin/login").set(...ip(2)).send({})).status).toBe(400); });
  it("rejects a bad enquiry phone number", async () => {
    const r = await request(app).post("/api/enquiries").set(...ip(3)).send({ name: "Asha", phone: "abc", message: "Hi" });
    expect(r.status).toBe(400);
  });
  it("rejects an enquiry when the hidden bot field is filled", async () => {
    const r = await request(app).post("/api/enquiries").set(...ip(4)).send({ name: "Bot", phone: "9290127449", message: "Buy now", website: "http://spam" });
    expect(r.status).toBe(400);
  });
  it("rejects an unknown sort option", async () => { expect((await request(app).get("/api/products?sort=;drop table").set(...ip(5))).status).toBe(400); });
  it("rejects oversized request bodies", async () => {
    const r = await request(app).post("/api/enquiries").set(...ip(6)).send({ name: "A", phone: "9290127449", message: "x".repeat(200_000) });
    expect(r.status).toBe(413);
  });
  it("returns JSON 404 for unknown API routes", async () => { const r = await request(app).get("/api/nope").set(...ip(7)); expect(r.status).toBe(404); expect(r.body.error).toBeDefined(); });
});

describe("hardening", () => {
  it("answers the host health check without needing the database", async () => { const r = await request(app).get("/api/live").set(...ip(11)); expect(r.status).toBe(200); });
  it("sets security headers and hides the framework", async () => {
    const r = await request(app).get("/api/nope").set(...ip(8));
    expect(r.headers["x-content-type-options"]).toBe("nosniff");
    expect(r.headers["x-powered-by"]).toBeUndefined();
  });
  it("rate-limits repeated enquiries from one visitor", async () => {
    const codes: number[] = [];
    for (let i = 0; i < 7; i++) codes.push((await request(app).post("/api/enquiries").set(...ip(9)).send({ name: "A" })).status);
    expect(codes).toContain(429);
  });
  it("rate-limits repeated failed logins", async () => {
    const codes: number[] = [];
    for (let i = 0; i < 12; i++) codes.push((await request(app).post("/api/admin/login").set(...ip(10)).send({})).status);
    expect(codes).toContain(429);
  });
});

describe("image upload safety", () => {
  it("signs uploads with the secret and only for our folder and formats", () => {
    const s = uploadSignature();
    const expected = crypto.createHash("sha1").update(`allowed_formats=jpg,jpeg,png,webp&folder=sri-balaji-cards&timestamp=${s.timestamp}secret`).digest("hex");
    expect(s.signature).toBe(expected);
    expect(JSON.stringify(s)).not.toContain("secret");
  });
  it("accepts only images from our own Cloudinary folder", () => {
    expect(isOurImage("https://res.cloudinary.com/democloud/image/upload/v1/sri-balaji-cards/a.jpg", "sri-balaji-cards/a")).toBe(true);
    expect(isOurImage("https://evil.example/a.jpg", "sri-balaji-cards/a")).toBe(false);
    expect(isOurImage("https://res.cloudinary.com/othercloud/image/upload/v1/sri-balaji-cards/a.jpg", "sri-balaji-cards/a")).toBe(false);
    expect(isOurImage("https://res.cloudinary.com/democloud/image/upload/v1/x.jpg", "other-folder/x")).toBe(false);
  });
});
