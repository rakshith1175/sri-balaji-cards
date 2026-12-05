import crypto from "node:crypto";
import { NextFunction, Request, Response } from "express";
import { prisma } from "./db.js";
import { env } from "./env.js";

export const COOKIE = "sbc_session";
const IDLE_MS = 8 * 60 * 60 * 1000;          // signed out after 8 hours without activity
const ABSOLUTE_MS = 7 * 24 * 60 * 60 * 1000; // and always after 7 days
export const sha256 = (s: string) => crypto.createHash("sha256").update(s).digest("hex");

declare global { namespace Express { interface Request { admin?: { id: string; email: string; csrf: string; sessionId: string } } } }

export const cookieOptions = { httpOnly: true, secure: env.NODE_ENV === "production", sameSite: "strict" as const, path: "/", maxAge: IDLE_MS };

export async function createSession(adminId: string) {
  const token = crypto.randomBytes(32).toString("base64url");
  const csrf = crypto.randomBytes(24).toString("base64url");
  await prisma.session.create({ data: { adminId, tokenHash: sha256(token), csrfToken: csrf, expiresAt: new Date(Date.now() + IDLE_MS) } });
  return { token, csrf };
}

const safeEqual = (a: string, b: string) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

// Server-side authorization: every /api/admin route except login goes through this.
export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies?.[COOKIE];
  if (typeof token !== "string" || !token) return res.status(401).json({ error: "Please sign in" });
  const s = await prisma.session.findUnique({ where: { tokenHash: sha256(token) }, include: { admin: true } });
  const now = Date.now();
  if (!s || s.expiresAt.getTime() < now || s.createdAt.getTime() + ABSOLUTE_MS < now) {
    if (s) await prisma.session.delete({ where: { id: s.id } }).catch(() => {});
    res.clearCookie(COOKIE, { path: "/" });
    return res.status(401).json({ error: "Your session has ended. Please sign in again." });
  }
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && !safeEqual(req.get("x-csrf-token") ?? "", s.csrfToken))
    return res.status(403).json({ error: "Security check failed. Refresh the page and try again." });
  if (s.expiresAt.getTime() - now < IDLE_MS - 5 * 60 * 1000) // slide the idle window, at most every 5 minutes
    await prisma.session.update({ where: { id: s.id }, data: { expiresAt: new Date(Math.min(now + IDLE_MS, s.createdAt.getTime() + ABSOLUTE_MS)) } });
  req.admin = { id: s.admin.id, email: s.admin.email, csrf: s.csrfToken, sessionId: s.id };
  next();
}

export async function audit(req: Request, action: string, o: { entity?: string; entityId?: string; meta?: object; adminId?: string } = {}) {
  await prisma.auditLog.create({ data: { action, entity: o.entity, entityId: o.entityId, meta: o.meta, adminId: o.adminId ?? req.admin?.id, ip: req.ip } })
    .catch(e => console.error("audit failed", e));
}
