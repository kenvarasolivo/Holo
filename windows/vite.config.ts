import { defineConfig } from "vite";
export default defineConfig({
  root: "windows",
  publicDir: "../public",
  build: { outDir: "bin/site", emptyOutDir: true },
});
