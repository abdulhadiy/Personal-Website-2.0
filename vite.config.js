import { defineConfig } from "vite";
import { copyFileSync, cpSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const projectRoot = dirname(fileURLToPath(import.meta.url));

function copyClassicSiteAssets() {
  return {
    name: "copy-classic-site-assets",
    apply: "build",
    closeBundle() {
      const outputAssets = resolve(projectRoot, "dist/assets");
      mkdirSync(outputAssets, { recursive: true });

      for (const file of ["site-preferences.js", "site-sounds.js", "tuntun-native.js", "detail-hover.js", "bibit-stocks-lock.js", "dot-grid-warp.js", "logo-click.js", "portfolio-motion.bundle.js", "logo-provided.svg", "logo-dark.svg"]) {
        copyFileSync(resolve(projectRoot, "assets", file), resolve(outputAssets, file));
      }

      for (const directory of [
        "tuntun-native/figma/dark-mode",
        "bibit-transaction/figma/dark-mode",
        "bibit-stocks/figma/dark",
      ]) {
        cpSync(resolve(projectRoot, "assets", directory), resolve(outputAssets, directory), {
          recursive: true,
        });
      }

      cpSync(resolve(projectRoot, "assets/sounds"), resolve(outputAssets, "sounds"), {
        recursive: true,
      });
    },
  };
}

export default defineConfig({
  plugins: [copyClassicSiteAssets()],
  build: {
    rollupOptions: {
      input: {
        home: resolve(projectRoot, "index.html"),
        blurIn: resolve(projectRoot, "blur-in.html"),
        tuntun: resolve(projectRoot, "tuntun-0-to-1.html"),
        bibit: resolve(projectRoot, "bibit-transaction.html"),
        bibitStocks: resolve(projectRoot, "bibit-stocks.html"),
      },
    },
  },
});
