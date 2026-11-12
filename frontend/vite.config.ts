import { defineConfig } from "vite";
import preact from "@preact/preset-vite";
import { readFileSync } from "node:fs";

// Tiny first-party bootstrap resources should not each cost a blocking
// round-trip. Keep their source files for editorial pages and tests; embed
// identical bytes in the built Home. Nginx adds its per-response CSP nonce.
function inlineBootstrap() {
  return {
    name: "latente-inline-bootstrap",
    transformIndexHtml(html: string) {
      for (const name of ["consent.js", "theme.js", "google-tag.js"]) {
        const content = readFileSync(new URL(`./public/${name}`, import.meta.url), "utf8");
        html = html.replace(`<script src="/${name}"></script>`, `<script>${content}</script>`);
      }
      const css = readFileSync(new URL("./public/consent.css", import.meta.url), "utf8");
      return html.replace('<link rel="stylesheet" href="/consent.css"/>', `<style>${css}</style>`);
    },
  };
}

export default defineConfig({
  plugins: [preact(), inlineBootstrap()],
  server: { proxy: { "/api": "http://127.0.0.1:8000" } },
  build: { sourcemap: false, target: "es2022" },
});

