// Cloudflare Pages adapter configuration for Next.js
// See https://opennext.js.org/cloudflare/
import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default defineCloudflareConfig({
  // Incremental cache disabled for simplicity; can be enabled with R2 later
  // incrementalCache: r2IncrementalCache,
});
