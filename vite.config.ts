import { defineConfig } from "vite";
import vinext from "vinext";
import { cloudflare } from "@cloudflare/vite-plugin";
import { createHash } from "node:crypto";
import { patchCssModules } from "vite-css-modules";
import path from "node:path";
import { fileURLToPath } from "node:url";
import nextConfig from "./next.config.ts";

export default defineConfig({
  resolve: {
    alias: [
      { find: "@node-rs/argon2", replacement: fileURLToPath(new URL("./cloudflare/passwords.ts", import.meta.url)) },
      { find: "./image-processing", replacement: fileURLToPath(new URL("./cloudflare/image-processing.ts", import.meta.url)) },
    ],
  },
  plugins: [
    patchCssModules({ exportMode: "default" }),
    vinext({ nextConfig: {
      ...nextConfig,
      output: undefined,
      outputFileTracingIncludes: undefined,
    } }),
    cloudflare({
      viteEnvironment: {
        name: "rsc",
        childEnvironments: ["ssr"],
      },
    }),
  ],
  css: {
    modules: {
      generateScopedName(name: string, filename: string) {
        const relativePath = path.relative(import.meta.dirname, filename.replace(/\?.*$/, "")).replaceAll("\\", "/");
        return `_${name}_${createHash("sha256").update(relativePath).digest("hex").slice(0, 7)}`;
      },
    },
  },
});
