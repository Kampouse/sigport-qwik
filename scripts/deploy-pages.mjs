#!/usr/bin/env node
/**
 * Uploads the prerendered SSG output to Cloudflare Pages.
 *
 * Everything Pages needs is committed in `wrangler.jsonc` (project name and
 * `pages_build_output_dir`), so this is only a guard plus `wrangler pages
 * deploy` — no config is written, and no `WRANGLER=/path/to/other/checkout`
 * is needed. One-time per machine: `npm run cf:login`; once per project:
 * `npm run cf:create`.
 */
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');

if (!existsSync(join(root, 'dist', 'index.html'))) {
  console.error('dist/index.html is missing — run `npm run build` first.');
  process.exit(1);
}

const local = join(root, 'node_modules', '.bin', 'wrangler');
const hasLocal = existsSync(local);
const run = spawnSync(
  hasLocal ? local : 'npx',
  hasLocal ? ['pages', 'deploy'] : ['wrangler', 'pages', 'deploy'],
  { cwd: root, stdio: 'inherit' },
);

if (run.error) {
  console.error(
    `could not run wrangler — npm install, then retry.\n${run.error.message}`,
  );
  process.exit(1);
}

process.exit(run.status ?? 1);
