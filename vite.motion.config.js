import { defineConfig } from "vite";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";

const projectRoot = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  // library mode keeps process.env references; the browser has no `process`
  define: {
    "process.env.NODE_ENV": JSON.stringify("production"),
  },
  build: {
    lib: {
      entry: resolve(projectRoot, "assets/portfolio-motion.jsx"),
      name: "PortfolioMotion",
      formats: ["iife"],
      fileName: () => "portfolio-motion.bundle.js",
    },
    outDir: resolve(projectRoot, "assets"),
    emptyOutDir: false,
    minify: "oxc",
  },
});
