import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
// In development, /api calls go to the local backend so the login cookie works without CORS.
export default defineConfig({ plugins: [react()], server: { proxy: { "/api": "http://localhost:4000" } } });
