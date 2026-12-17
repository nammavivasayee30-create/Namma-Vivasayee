import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";

// npm run dev              → dev server; /api is proxied to the Go/Gin server on :8080
// npm run build            → production build in dist/
// npm run build:standalone → self-contained standalone/index.html (public app) and standalone/admin.html (admin app)
export default defineConfig(({ mode }) => {
  // "admin-standalone" builds the separate admin app (admin.html) as one self-contained file next to the
  // public app's standalone/index.html, so both share this site's data in the preview.
  const adminSingle = mode === "admin-standalone";
  const standalone = mode === "standalone" || adminSingle;
  // Web builds use absolute asset paths (deep links like /admin/content work); the single-file and
  // mobile builds use relative paths with hash URLs.
  const relative = standalone || mode === "mobile";
  return {
    base: relative ? "./" : "/",
    plugins: standalone ? [react(), viteSingleFile()] : [react()],
    define: standalone ? { "import.meta.env.VITE_ROUTER": JSON.stringify("hash") } : {},
    server: {
      // The assistant's rules live in backend/internal/app/assistant_prompt.md (one copy for server and app).
      fs: { allow: [".."] },
      proxy: {
        "/api": { target: "http://localhost:8080", changeOrigin: true },
      },
    },
    preview: {
      proxy: {
        "/api": { target: "http://localhost:8080", changeOrigin: true },
      },
    },
    build: {
      outDir: standalone ? "standalone" : "dist",
      emptyOutDir: !adminSingle,
      // Web and mobile builds contain both apps: index.html (public) and admin.html (administrators).
      rollupOptions: { input: adminSingle ? "admin.html" : standalone ? "index.html" : { main: "index.html", admin: "admin.html" } },
    },
  };
});
