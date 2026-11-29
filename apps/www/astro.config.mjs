// @ts-check

import cloudflare from "@astrojs/cloudflare";
import fumadocs from "@fumadocs/astro";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

// In dev the Cloudflare adapter renders pages inside workerd, where Fumadocs can't find its processed MDX and docs pages fail.
// Dev runs on Node instead; `astro build` and `astro preview` still use the adapter.
const isDev = process.argv.includes("dev");

export default defineConfig({
  // The site has no sessions and optimises images at build time, so it needs no KV or Images bindings.
  adapter: isDev ? undefined : cloudflare({ imageService: "compile" }),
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
