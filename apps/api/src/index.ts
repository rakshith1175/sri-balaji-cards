import { createApp } from "./app.js";
import { env } from "./env.js";
import { prisma } from "./db.js";

const server = createApp().listen(env.PORT, () => console.log(`API listening on :${env.PORT}`));
const stop = async () => { server.close(); await prisma.$disconnect(); process.exit(0); };
process.on("SIGTERM", stop); process.on("SIGINT", stop);
process.on("unhandledRejection", e => console.error("unhandledRejection", e));
process.on("uncaughtException", e => { console.error("uncaughtException", e); process.exit(1); }); // the host restarts it
