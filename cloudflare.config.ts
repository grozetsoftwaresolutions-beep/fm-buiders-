import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "fm-builders-workers-preview",
    entrypoint: "./cloudflare/preview-worker.ts",
    compatibilityDate: "2026-12-09",
    workersDev: true,
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/api/*", "/admin", "/admin/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      IMAGES: bindings.images(),
      APP_ORIGIN: bindings.secret(),
      DATABASE_URL: bindings.secret(),
    },
  }),
});
