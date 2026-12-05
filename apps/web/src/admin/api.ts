const BASE = import.meta.env.VITE_API_URL ?? "";
let csrf = "";
export const setCsrf = (t: string) => { csrf = t; };
export class ApiError extends Error { constructor(public status: number, message: string) { super(message); } }
export async function api<T = unknown>(path: string, method = "GET", body?: unknown): Promise<T> {
  const res = await fetch(`${BASE}/api${path}`, {
    method, credentials: "include",
    headers: { ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...(method !== "GET" ? { "X-CSRF-Token": csrf } : {}) },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, (data as { error?: string }).error ?? "Something went wrong");
  return data as T;
}
export const when = (iso: string) => new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
export const errText = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");
