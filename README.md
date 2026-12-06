# Sigport × Qwik

Nostr sign-in for a Qwik app on the **raw** `@sigport/core` API — no web
components, no React binding, no adapter package.

```bash
npm install
npm run dev        # http://localhost:5173
```

Deployed (static SSG) at **https://sigport-qwik.pages.dev/** via
`npm run deploy` — `npm run build` prerenders `dist/`, and
`scripts/deploy-pages.mjs` writes the Pages-only `wrangler.jsonc` and uploads it
(first run: `wrangler pages project create sigport-qwik --production-branch main`).
`qwik build` is *not* the build here: it runs `build.types` through an execa
shell that fails in this environment, so `build` is explicit
`build.client && build.server`.

## Files

| File | Role |
| --- | --- |
| `src/lib/sigport.ts` | the one session, a module singleton created at import |
| `src/lib/use-sigport.ts` | `useSigport()` — plain-JSON view + rows, detection, subscriptions |
| `src/components/sigport-signin.tsx` | the panel: rows, pairing code, error, sign out |
| `src/components/sigport-row.tsx` | one row; the click is a QRL so the prompt stays a gesture |
| `src/components/account-gate.tsx` | picks a kit or the signed-in line |
| `src/components/sigport-providers.tsx` | Google-style kit: `Continue with …` buttons |
| `src/components/sigport-button.tsx` | one branded button — SDK icon, label, small print |
| `src/components/sigport-view-screen.tsx` | one adapter screen: fields + action buttons |
| `src/components/sigport-screens.tsx` | every non-list screen: view, catalog, unlock, pairing |
| `src/components/sigport-qr.tsx` | pairing QR — one SVG path from `qrcode`'s `create()` matrix |
| `src/components/sigport-error.tsx` | a failure: hairline red, the text, one Dismiss |
| `src/components/sigport-options.tsx` | the card's buttons — provider rows + the QR entry |

## Styling: Tailwind v4, no stylesheet

There is no `.sigport-*` CSS any more — every class in the JSX is a Tailwind
utility, so a component cannot drift from its style. `src/global.css` is only
`@import "tailwindcss"` plus the two font stacks in `@theme`; `tailwindcss()`
from `@tailwindcss/vite` is a Vite plugin in `vite.config.ts` (no PostCSS, no
`tailwind.config.js`), so the same setup covers the client build and the SSG
adapter. Page fill, type, antialiasing, `scheme-light-dark` and the
invert-on-select all live on `<body>` in `src/root.tsx`; `dark:` follows
`prefers-color-scheme`, verified by emulating both schemes.

**Never let two utilities of the same property compete.** Tailwind resolves
them by **stylesheet** order, not class order — `bg-white bg-black` is white,
and `justify-start justify-center` is left-aligned, whatever order you wrote
them in. That painted the primary button white-on-white and left it
left-aligned on the first conversion. The base class list now carries shape
only (`flex min-h-10 rounded-lg border px-3 py-1.5 text-sm`), and each variant
branch owns its own colours and alignment.

## Two kits, one set of screens

`SigportProviders` is the Google-OAuth-shaped kit: a short stack of branded
buttons (`Continue with a browser extension`, `Continue with a passkey`,
`Create a new identity`, `Continue as a guest`) and one purpose-built
`Scan a QR code to log in`, which goes straight to the pairing code — the
signer-app catalog is no longer an intermediate click, it hangs off the QR as
`Which apps can scan this?`.
`SigportSignIn` is the full list, every row the store planned, plus the signer
app catalog. Both hand off to the same `SigportScreens`, so a passkey view, a
local identity, a pairing and an unlock behave identically in either one — and
both are self-contained, so **render one kit per page**, never both, or the two
copies of `SigportScreens` end up in the DOM side by side.

The SDK's default pairing relays (`relay.damus.io`, `nos.lol`, `relay.nsec.app`)
never complete a WebSocket from every network — two of them time out and damus
errors on a filtered connection, so no pairing code ever exists and the panel
sits on "waiting for a relay" with no QR. `src/lib/relays.ts` pairs through
`relay.primal.net` first (all five there answered a raw `new WebSocket()`),
with a picker to re-pair through another one.

A NIP-46 pairing is scanned, not pasted: `SigportQr` draws the
`nostrconnect://` URI as one SVG path (37 modules, error correction M, 208px)
with a white quiet zone, and the copyable code stays under it for a desktop
tab. Catalog rows split by `link`: `open` rows start `choose('remote')` in
place (`Pair with Nsec.app`), `download` rows are plain links to the store
page (`Get Amber`, `Get Primal`) — a download page is not a sign-in.

`SigportButton` is the primitive underneath: the icon comes from the SDK's own
`ICONS`, the label is the sentence, the note is the small print, and the click
stays a QRL. Practical consequence: passkey's `run(actionId, values)` reads the
inputs through the parent, and the parent reads them from the DOM at click time —
so the inputs are deliberately uncontrolled. Forward `icons={ICONS.phone}` for the
signer-app entry; `ICONS` also carries `passkey`, `key`, `wallet`, `eye`,
`compass`, `plus`.

The demo at `/` renders the provider kit inside `AccountGate`; `SigportSignIn` is
there for an "all the ways" page — same `src/routes`, so it deploys the same way.

## What the SDK gives you

```ts
getState(): SigportState             // status, plan, pairing, busy, error, accounts
subscribe(listener): () => void       // returns its unsubscribe
describeRows(store, state)            // { shown, others } of plain JSON rows
detect(): Promise<Plan>               // reads the page: needs `window`
choose(id): Promise<void>             // sign in with one click, or open a view
manager: AccountManager               // applesauce — `manager.active` is the account
```

## The four Qwik laws this app proves

1. **Never hold `SigportState` or an `IAccount` in a signal.** Accounts wrap
   signers (class instances); Qwik drops class instances from serialized state
   silently — the page renders, every click dies. `useSigport` reduces the store
   to `SigportView` (strings and booleans) plus rows, and keeps the session in
   `src/lib/sigport.ts`.
2. **The signed-in account is `sigport.manager.active`, not `state.accounts`.**
   `accounts` is what is *remembered*; a guest/throwaway sign-in only appears on
   the account manager. Node proof: after `choose('guest')`,
   `getState().accounts.length === 0` while `manager.active.pubkey` is set.
3. **A component-scope closure captured by `useVisibleTask$` kills the prerender
   with `QWIK ERROR Code(3)`** (the SSG page ships a 500). Inline the task body;
   module-scope helpers are fine, closures are not.
4. **Conditional UI must switch on a prop, not on a signal read in JSX.**
   `{sig.value ? <A/> : <B/>}` compiles to a toggle that only re-evaluates
   nullishness, so `''` never flips to a key. `AccountGate` re-renders whole
   when its `pubkey` prop changes; the demo route also runs `useSigport()`
   itself, because a write to a parent's signal from a QRL invoked inside
   another QRL does not re-render that parent.

Two smaller ones, both load-bearing here: `useVisibleTask$`'s default
`intersection-observer` strategy never fires in a headless viewport, so the panel
uses `strategy: 'document-ready'` (there is no `eagerness` option on
`OnVisibleTaskOptions` in Qwik 1.20), and the panel surfaces `detect()` and
`choose()` failures verbatim instead of spinning forever.

## Verified

- `npx tsc --noEmit` clean; client and SSR builds clean; SSR 200 with a
  `qwik/json` state free of class instances.
- In a real browser: 8 rows render from live detection (Passkey, Just look
  around, Create a local identity, Remote signer, Read-only, Browser extension,
  MetaMask/OneKey disabled, plus 2 under "Other ways"); clicking *Just look
  around* signs in and the page becomes `Signed in as <pubkey>…` (each guest
  identity is new, so the key differs every run).
