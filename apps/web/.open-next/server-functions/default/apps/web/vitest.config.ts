import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

// apps/web is "type": "module", so __dirname is undefined here.
// new URL(".", import.meta.url) is this file's own folder (apps/web/),
// which works on every Node version in engines (>=20.9).
const here = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  // Next's tsconfig uses `jsx: preserve`; the React plugin supplies the
  // transform needed to import page components in tests.
  plugins: [react()],
  test: {
    environment: "node",
    exclude: [
      "**/node_modules/**",
      "**/dist/**",
      "**/build/**",
      "**/.next/**",
      "**/.open-next/**",
      "**/standalone/**",
    ],
  },
  resolve: { alias: { "@": here } },
});
