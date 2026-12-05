import { z } from "zod";
const schema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  PORT: z.coerce.number().default(4000),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  PUBLIC_SITE_URL: z.string().default("http://localhost:5173"),
  CORS_ORIGIN: z.string().default("http://localhost:5173"),
});
const parsed = schema.safeParse(process.env);
if (!parsed.success) { console.error("Invalid environment:", parsed.error.flatten().fieldErrors); process.exit(1); }
export const env = parsed.data;
