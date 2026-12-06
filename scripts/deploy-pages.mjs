#!/usr/bin/env node
/**
 * Deploys the prerendered SSG output to Cloudflare Pages.
 *
 * Pages reads `wrangler.jsonc` from the working directory and rejects Workers
 * keys in it (`assets`, `observability`), so this writes the Pages-only slice
 * and then uploads `dist/`.
 */
import { existsSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join, resolve } from "node:path";

const PROJECT = "sigport-qwik";
const root = resolve(import.meta.dirname, "..");
const dist = join(root, "dist");

if (!existsSync(join(dist, "index.html"))) {
  console.error("dist/index.html is missing — run `npm run build` first");
  process.exit(1);
}

writeFileSync(
  join(root, "wrangler.jsonc"),
  JSON.stringify(
    {
      name: PROJECT,
      pages_build_output_dir: "dist",
      compatibility_date: "2025-01-01",
    },
    null,
    2,
  ) + "\n",
);

// Qwik apps keep their toolchain in the repo; a sibling checkout's wrangler is a
// safer fallback than a global one that may not exist.
const wrangler = [
  process.env.WRANGLER,
  join(root, "node_modules/.bin/wrangler"),
  join(process.env.HOME ?? "", "dev/near-starter-kit/node_modules/.bin/wrangler"),
].filter(Boolean).find((candidate) => existsSync(candidate));

const args = ["pages", "deploy", "dist", "--project-name", PROJECT, "--branch", "main"];
const run = spawnSync(wrangler ?? "npx", wrangler ? args : ["wrangler", ...args], {
  cwd: root,
  stdio: "inherit",
});

process.exit(run.status ?? 1);
