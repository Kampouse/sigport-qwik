# Sigport × Qwik

Nostr sign-in for a Qwik app on the **raw** `@sigport/core` API — no web
components, no React binding, no adapter package. One card: a passkey, a local
identity, a guest, or a signer app via a QR code.

- Production: **https://sigport-qwik.pages.dev** (static SSG on Cloudflare Pages)
- Also `/all` on the same host: every row, "Other ways" included

## Quick start

Node **20.19+** (`npm run cf:login` needs wrangler 4).

```bash
npm install
npm run dev          # http://localhost:5173
npm run check        # prettier + eslint + tsc — run before pushing
```

## Commands

| Command                     | What it does                                                                                                |
| --------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `npm run dev`               | Vite dev server, SSR mode, HMR                                                                              |
| `npm run build`             | `build.client` (browser + prerender) then `build.server` (the static adapter picks the pages to pre-render) |
| `npm run preview`           | build, then serve `dist/` on :4173 through `wrangler pages dev` — the same runtime Pages uses               |
| `npm run typecheck`         | `tsc --noEmit`                                                                                              |
| `npm run lint` / `lint:fix` | eslint over `src/**/*.ts*`                                                                                  |
| `npm run fmt` / `fmt:check` | prettier (`.prettierrc.json`)                                                                               |
| `npm run check`             | all three checks, what CI should run                                                                        |
| `npm run deploy`            | build, then upload `dist/` to Pages                                                                         |
| `npm run deploy:only`       | upload the existing `dist/` (no build)                                                                      |
| `npm run cf:login`          | one-time `wrangler login` on this machine                                                                   |
| `npm run cf:create`         | one-time `wrangler pages project create`                                                                    |
| `npm run clean`             | remove `dist/`, `server/`, `tmp/`, `.wrangler/`                                                             |
| `npm run pack:lib`          | tarball of `@jemartel01/sigport-qwik` (`-- --dry-run` to list it)                                           |

`npm run build` is `build.client && build.server` on purpose: the Qwik CLI's own
`qwik build` runs the type build through a shell that fails here, so the two
Vite passes are spelled out.

## Layout

The sign-in kit is the **`@jemartel01/sigport-qwik`** package in `packages/sigport-qwik`;
this app is its demo, on Cloudflare Pages.

```
packages/sigport-qwik/    the published package — card, screens, hook, session
src/components/           the app's own: the signed-in gate and the theme switch
src/routes/index.tsx      /      AccountGate: four rows + "Scan a QR code"
src/routes/all/index.tsx  /all   SigportSignIn: every row, "Other ways" included
```

`npm install -D` links the workspace, so an edit in `packages/sigport-qwik/src`
shows up in `npm run dev` with no build step: the package ships its TypeScript
source and this app's Qwik optimizer transforms it, which keeps its `$` and its
components resumable. `src/global.css` names the package in `@source` because
Tailwind does not scan `node_modules`.

| File                      | Job                                                            |
| ------------------------- | -------------------------------------------------------------- |
| `account-gate.tsx`        | signed-out ⇒ `SigportLogin`; signed-in ⇒ the pubkey + Sign out |
| `theme-toggle.tsx`        | the `html.dark` switch (both icons in CSS)                     |
| `routes/index.tsx`        | the demo page                                                  |
| `routes/all/index.tsx`    | the full list kit                                              |
| `routes/custom/index.tsx` | the same card, restyled and reworded from outside              |

Every other component lives in `packages/sigport-qwik` — see its README for the
full surface (`SigportLogin`, `useSigport`, `session` and the primitives).

Render **one kit per page**: `/` uses `AccountGate`, `/all` uses
`SigportSignIn`. Both mount `SigportScreens`; two kits on one page would put
two copies of the screens in the DOM.

## Theming

The palette is better-auth/better-hub's, ported as tokens in `src/global.css`:
`hubLight` on `:root`, Midnight on `:root.dark`, mapped to Tailwind through
`@theme inline` — so `bg-card`, `border-border`, `text-muted-foreground` are
ordinary utilities. Change a colour in one place, both the card and the buttons
follow.

Dark is a **class** (`html.dark`), not a media query: `@custom-variant dark`
makes `dark:` follow it, the class is set before first paint in `src/root.tsx`
(stored choice, else the system preference), and `ThemeToggle` flips it and
stores the choice. Both icons sit in the DOM and `dark:hidden` / `dark:block`
picks one — a signal written inside the toggle's own QRL would not re-render.

## Deploying

```bash
npm run cf:login      # once per machine
npm run cf:create     # once per project (already done for sigport-qwik)
npm run deploy        # build + upload to the production branch
```

`wrangler.jsonc` is committed and holds only Pages keys (`name`,
`pages_build_output_dir`, `compatibility_date`) — Workers keys such as
`assets` or `observability` make Pages reject the file. `deploy-pages.mjs` is a
guard plus `wrangler pages deploy`; nothing is written at deploy time, and no
`WRANGLER=` path to another checkout is needed.

An upload that is not on `main` lands as a preview: `https://<hash>.sigport-qwik.pages.dev`,
which is the safest way to check a change on a phone.

## Debugging

`window.__sig` is the live session (`src/lib/sigport.ts`), so the console can
answer the questions the UI cannot:

```js
__sig.getState(); // screen, busy, pairing, error, accounts
__sig.getState().pairing; // { uri, relay, checks } while pairing
__sig.manager.active; // the account that can sign now
new WebSocket('wss://relay.primal.net'); // does this network reach it?
```

A pairing that never yields a code is usually the relay, not the app: the store
sits on `pairing: { uri: null, checks: [...] }` and every check is `timeout`.

## Rules this app is built on

Each one is here because it broke the app first.

1. **No class instance in a signal or the store.** Accounts wrap signers; Qwik
   drops class instances from serialized state silently — the page renders and
   every click dies. `useSigport()` reduces the session to strings and booleans.
2. **No nullable store read inside JSX.** JSX is evaluated in a later pass than
   the guard that built it, so `pairing.value.uri` throws after the phone
   approves. Compute a non-nullable signal (`pairingUri`, `screen`) and pass
   primitives (`uri: string`) as props.
3. **Conditional UI switches on a prop, not a signal read in JSX.**
   `{flag ? <A/> : <B/>}` compiles to a toggle that only re-evaluates
   nullishness; `''` never flips it and Back leaves the panel on screen.
4. **A signal written inside a QRL does not re-render its own JSX.** The toggle
   swaps icons in CSS instead; state that must repaint is written from a task.
5. **Two Tailwind utilities of one property resolve by stylesheet order, not
   class order.** Keep base classes shape-only (`flex min-h-10 rounded-md
border px-3`); each variant branch owns its colours and alignment.
6. **`README` and code move together.** A component that changes shape changes
   its row in the table above.
