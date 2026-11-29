// @ts-check

import cloudflare from "@astrojs/cloudflare";
import fumadocs from "@fumadocs/astro";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

export default defineConfig({
  // The site has no sessions and optimises images at build time, so it needs no KV or Images bindings.
  adapter: cloudflare({ imageService: "compile" }),
  session: false,
  integrations: [
    fumadocs({
      components: "./src/components/mdx.tsx",
      includeProcessedMarkdown: true,
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
