import { staticAdapter } from "@builder.io/qwik-city/adapters/static/vite";
import { extendConfig } from "@builder.io/qwik-city/vite";
import baseConfig from "../../vite.config";

// Prerenders every route to plain HTML. `origin` is what SSG writes into the
// generated links, so it must be the URL the site is served from.
export default extendConfig(baseConfig, () => {
  return {
    build: {
      ssr: true,
      rollupOptions: {
        input: ["@qwik-city-plan"],
      },
    },
    plugins: [
      staticAdapter({
        origin: process.env.PUBLIC_ORIGIN ?? "https://sigport-qwik.pages.dev",
      }),
    ],
  };
});
