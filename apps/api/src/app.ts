import "express-async-errors";
import express, { NextFunction, Request, Response } from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import { env } from "./env.js";
import { publicRouter } from "./routes/public.js";
import { adminRouter } from "./routes/admin.js";
import { seoRouter } from "./routes/seo.js";

export function createApp() {
  const app = express();
  app.set("trust proxy", 1); // behind Render's proxy: needed for correct client IPs in rate limits
  app.disable("x-powered-by");
  app.use(helmet());
  // In production, refuse plain-HTTP API calls (the host's proxy sets x-forwarded-proto). Health checks are exempt.
  app.use((req, res, next) => {
    if (env.NODE_ENV === "production" && req.path !== "/api/health" && req.get("x-forwarded-proto") === "http") return res.status(400).json({ error: "HTTPS required" });
    next();
  });
  app.use(cors({ origin: env.CORS_ORIGIN.split(",").map(s => s.trim()), credentials: true }));
  // One JSON log line per request (no query strings or bodies, so no personal data) for Render's log viewer.
  app.use((req, res, next) => {
    const t = Date.now(), path = req.originalUrl.split("?")[0]; // originalUrl keeps the full path and drops the query string
    res.on("finish", () => { if (path !== "/api/live" && path !== "/api/health" && env.NODE_ENV !== "test") console.log(JSON.stringify({ t: new Date().toISOString(), m: req.method, p: path, s: res.statusCode, ms: Date.now() - t })); });
    next();
  });
  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());
  app.use("/api", rateLimit({ windowMs: 60_000, limit: 300, standardHeaders: "draft-7", legacyHeaders: false, message: { error: "Too many requests. Please slow down." } }));
  app.use("/api/admin", (_req, res, next) => { res.set("Cache-Control", "no-store"); next(); }); // never cache admin data
  app.use("/api/admin", adminRouter);
  app.use(seoRouter);
  app.use("/api", publicRouter);
  app.use("/api", (_req, res) => res.status(404).json({ error: "Not found" }));
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (typeof err === "object" && err && (err as { code?: string }).code === "P2002") return res.status(409).json({ error: "That ID or web address is already used" });
    if (typeof err === "object" && err && (err as { code?: string }).code === "P2025") return res.status(404).json({ error: "Not found" });
    const status = (err as { status?: number }).status; // e.g. 413 body too large, 400 malformed JSON
    if (typeof status === "number" && status >= 400 && status < 500) return res.status(status).json({ error: status === 413 ? "Request too large" : "Invalid request" });
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  });
  return app;
}
