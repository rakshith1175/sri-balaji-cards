import { defineConfig } from "vitest/config";
// Safe defaults so `npm test` never touches a real database. `npm run test:db` loads .env.test instead.
export default defineConfig({ test: { env: {
  DATABASE_URL: process.env.DATABASE_URL ?? "postgresql://test:test@localhost:5432/test",
  NODE_ENV: "test", CLOUDINARY_CLOUD_NAME: "democloud", CLOUDINARY_API_KEY: "key", CLOUDINARY_API_SECRET: "secret" } } });
