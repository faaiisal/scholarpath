import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// apps/web is "type": "module", so __dirname is undefined here.
// new URL(".", import.meta.url) is this file's own folder (apps/web/),
// which works on every Node version in engines (>=20.9).
const here = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  test: { environment: "node" },
  resolve: { alias: { "@": here } },
});
