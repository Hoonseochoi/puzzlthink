import { defineConfig } from "vite";
import vinext from "vinext";
import { cloudflare } from "@cloudflare/vite-plugin";
import { staticAssetsAdapter } from "@vinext/cloudflare/cache/static-assets-adapter";
import lucideOneModule from "./scripts/build/lucide-one-module.mjs";

export default defineConfig({
  // src/lib/og.tsx: the key of the cached link-preview images, new on every build.
  define: { __OG_BUILD__: JSON.stringify(Date.now().toString(36)) },
  // Fonts stay files (cached, fetched only where used) even when small, never data: URLs in the shared CSS.
  build: { assetsInlineLimit: (file: string) => (file.endsWith('.woff2') ? false : undefined) },
  plugins: [
    // Every lucide icon in one module (one chunk), not ~70 tiny per-icon chunks per page.
    lucideOneModule(import.meta.dirname),
    vinext({
      cache: { cdn: staticAssetsAdapter() },
      prerender: { routes: "*" },
    }),
    cloudflare({
      viteEnvironment: {
        name: "rsc",
        childEnvironments: ["ssr"],
      },
    }),
  ],
});
