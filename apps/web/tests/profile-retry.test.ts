import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const webRoot = fileURLToPath(new URL("..", import.meta.url));

// Component-interaction testing would require a new dependency. These checks
// verify the retry wiring that makes a successful fetch clear a prior error.
describe("section page retry clears previous errors", () => {
  for (const name of [
    "education",
    "languages",
    "experience",
    "achievements",
    "references",
  ]) {
    it(`${name} clears error before refetching`, () => {
      const src = fs.readFileSync(
        path.join(webRoot, "app", "(app)", name, "page.tsx"),
        "utf8"
      );
      expect(src).toMatch(/try\s*\{\s*setError\(null\);/);
      expect(src).toMatch(/\[reloadKey\]/);
      expect(src).toMatch(/onClick=\{retry\}/);
    });
  }
});
