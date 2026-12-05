import crypto from "node:crypto";
import { env } from "../env.js";

export const FOLDER = "sri-balaji-cards";
export const cloudinaryEnabled = () => !!(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET);
const sign = (params: Record<string, string | number>) =>
  crypto.createHash("sha1").update(Object.keys(params).sort().map(k => `${k}=${params[k]}`).join("&") + env.CLOUDINARY_API_SECRET).digest("hex");

// The browser uploads straight to Cloudinary using this one-time signature, so the API secret never leaves the server.
export function uploadSignature() {
  const params = { allowed_formats: "jpg,jpeg,png,webp", folder: FOLDER, timestamp: Math.floor(Date.now() / 1000) };
  return { ...params, signature: sign(params), cloudName: env.CLOUDINARY_CLOUD_NAME!, apiKey: env.CLOUDINARY_API_KEY! };
}
export const isOurImage = (url: string, publicId: string) =>
  url.startsWith(`https://res.cloudinary.com/${env.CLOUDINARY_CLOUD_NAME}/image/upload/`) && publicId.startsWith(`${FOLDER}/`);

export async function destroyImage(publicId: string) {
  if (!cloudinaryEnabled() || !publicId.startsWith(`${FOLDER}/`)) return;
  try {
    const params = { public_id: publicId, timestamp: Math.floor(Date.now() / 1000) };
    const body = new URLSearchParams({ ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])), api_key: env.CLOUDINARY_API_KEY!, signature: sign(params) });
    await fetch(`https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/image/destroy`, { method: "POST", body });
  } catch (e) { console.error("cloudinary destroy failed", e); } // best effort: a leftover file is harmless
}
