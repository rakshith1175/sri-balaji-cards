// One-time owner account setup:  npm run admin:create
import readline from "node:readline";
import { hash } from "@node-rs/argon2";
import { z } from "zod";
import { prisma } from "../db.js";

function ask(q: string, hidden = false): Promise<string> {
  return new Promise(resolve => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    const w = (rl as any)._writeToOutput;
    if (hidden) (rl as any)._writeToOutput = (s: string) => { if (s.includes(q)) w.call(rl, s); else if (/[\r\n]/.test(s)) w.call(rl, "\n"); };
    rl.question(q, a => { rl.close(); resolve(a); });
  });
}
async function main() {
  const email = (await ask("Owner email: ")).trim().toLowerCase();
  if (!z.string().email().safeParse(email).success) throw new Error("That is not a valid email address.");
  if (await prisma.adminUser.findUnique({ where: { email } })) throw new Error("An account with that email already exists.");
  const pw = await ask("Password (12+ characters): ", true);
  if (pw.length < 12) throw new Error("Use at least 12 characters.");
  if (pw !== await ask("Repeat password: ", true)) throw new Error("Passwords do not match.");
  await prisma.adminUser.create({ data: { email, passwordHash: await hash(pw, { memoryCost: 19456, timeCost: 2, parallelism: 1 }) } });
  console.log("\nAdmin account created. Sign in at /admin.");
}
main().catch(e => { console.error("\n" + e.message); process.exitCode = 1; }).finally(() => prisma.$disconnect());
