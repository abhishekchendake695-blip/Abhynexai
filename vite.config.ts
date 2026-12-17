import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "tailwindcss";
import autoprefixer from "autoprefixer";
import { portfolio, services } from "./src/data/content";

/** Emits sitemap.xml and robots.txt into dist/ using VITE_SITE_URL. */
const seoFiles = (site: string): Plugin => ({
  name: "seo-files",
  generateBundle() {
    const paths = ["", "/about", "/services", "/portfolio", "/pricing", "/contact", "/faq", "/quote", "/privacy", "/terms",
      ...services.map((s) => `/services/${s.slug}`), ...portfolio.map((p) => `/portfolio/${p.slug}`)];
    const urls = paths.map((p) => `  <url><loc>${site}${p}</loc></url>`).join("\n");
    this.emitFile({ type: "asset", fileName: "sitemap.xml", source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n` });
    this.emitFile({ type: "asset", fileName: "robots.txt", source: `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /client\nSitemap: ${site}/sitemap.xml\n` });
  },
});

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react(), seoFiles((env.VITE_SITE_URL || "https://example.com").replace(/\/$/, ""))],
    css: { postcss: { plugins: [tailwindcss(), autoprefixer()] } },
    server: { port: 5173, proxy: { "/api": "http://localhost:4000" } },
    build: {
      rollupOptions: {
        output: { manualChunks: { vendor: ["react", "react-dom", "react-router-dom"], motion: ["framer-motion"], supabase: ["@supabase/supabase-js"] } },
      },
    },
  };
});
