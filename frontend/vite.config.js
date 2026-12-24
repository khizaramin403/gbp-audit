import { copyFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

/** Fills in the site's address for link previews and adds a real 404 page for unknown addresses. */
function sitePages(siteUrl) {
  return {
    name: "site-pages",
    transformIndexHtml: (html) => html.replaceAll("%SITE_URL%", siteUrl),
    writeBundle: ({ dir }) => copyFileSync(join(dir, "index.html"), join(dir, "404.html")),
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL; // set by Vercel during a build
  const siteUrl = env.VITE_SITE_URL || (vercelHost ? `https://${vercelHost}` : "http://localhost:5173");

  return {
    plugins: [react(), tailwindcss(), sitePages(siteUrl.replace(/\/+$/, ""))],
    resolve: {
      alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    },
    // The backend allows http://localhost:5173 by default, so never drift to another port.
    server: { host: "localhost", port: 5173, strictPort: true },
  };
});
