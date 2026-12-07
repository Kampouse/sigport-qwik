# `@jemartel01/sigport-qwik`

Nostr sign-in for Qwik, on the raw [`@sigport/core`](https://www.npmjs.com/package/@sigport/core)
API — one card, four ways in, and a QR code a signer app scans. No web
components, no React binding, no second session to keep in sync.

```bash
npm install -D @jemartel01/sigport-qwik
npm install @sigport/core qrcode
```

`-D` because the Qwik starter refuses any _dependency_ whose name contains
"qwik" (`errorOnDuplicatesPkgDeps`); it is bundled at build time either way.

## The whole thing

```tsx
import { $, component$, useSignal } from '@builder.io/qwik';
import { SigportLogin, session, useSigport } from '@jemartel01/sigport-qwik';

export default component$(() => {
  const { view } = useSigport();
  const pubkey = useSignal('');

  return view.value.activePubkey ? (
    <>
      <p>Signed in as {view.value.activePubkey.slice(0, 12)}…</p>
      <button onClick$={$(() => session().signOut())}>Sign out</button>
    </>
  ) : (
    <SigportLogin
      appName="My app"
      onAccount$={$((key) => (pubkey.value = key))}
    />
  );
});
```

`SigportLogin` is the card: "Continue with a browser extension", "Continue with a
passkey", "Create a new identity", "Continue as a guest", and "Scan a QR code to
log in" — with every screen a passkey, a local identity, an unlock or a pairing
needs. It calls `onAccount$` with the public key once someone is signed in.

`useSigport()` is the state, as plain JSON: `view`, `rows`, `catalog`,
`pairingUri`, `hasPairing`, `screen`, `hasScreen`. `session()` is the store
itself — `signOut()`, `manager`, `getState()` — and a console `__sig` handle.

## Styling

The components are styled with the same tokens better-auth's `better-hub` uses
(`bg-card`, `border-border`, `text-muted-foreground`, `bg-primary`), so a parent
that already has shadcn-style tokens gets the right look with no CSS from this
package. To supply them, in your `global.css`:

```css
@import 'tailwindcss';
@custom-variant dark (&:where(.dark, .dark *));

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);
  --color-destructive: var(--destructive);
  --color-link: var(--link);
}

:root {
  --background: #ffffff;
  --foreground: #18181b;
  /* …the rest of a light palette… */
}
:root.dark {
  --background: #030304;
  --foreground: #fafafa;
  /* …and a dark one… */
}
```

Tailwind does not scan `node_modules`, so point it at this package's source or
the utilities are never generated:

```css
@source "../node_modules/@jemartel01/sigport-qwik/src";
```

## Using one piece

Two kinds of export, two levels of coupling:

- **Primitives — no session.** `SigportButton`, `SigportRow`, `SigportError`,
  `SigportQr`, `Show`, `cx`. Props in, callbacks out; they never call
  `useSigport()`, so a page that renders only these creates no store (verified:
  `window.__sig` stays undefined, and a click still works after resumability).
  `SigportRow` takes `SigportRowData`, so a row can be built by hand
  (`{ id, label }` is enough) instead of constructing `@sigport/core`'s `Row`.
- **Everything else — one shared store.** `SigportOptions`, `SigportScreens`,
  `SigportPairingPanel`, `SigportProviders`, `SigportSignIn`, `SigportLogin`
  all read the same module-level session, which the first one to render creates.
  So `SigportOptions` on its own is a working sign-in kit (verified: guest
  sign-in from a page with no card), and a mix of them shares one account unless
  they name different scopes (next section).

## Passkeys on another of your domains

A passkey is only offered to the site it was made on. To use one from another of
your domains, name that domain — and have it list this origin in
`https://{rpId}/.well-known/webauthn` (Related Origin Requests):

```json
{ "origins": ["https://sigport-qwik.pages.dev"] }
```

```tsx
import { setPasskey } from '@jemartel01/sigport-qwik';

setPasskey({ rpId: 'jematel.dev', rpName: 'Jematel', salt: '…', info: '…' });
```

Call it before the first `session()`: the adapter is built once, and only the
salt/info that made the passkey's key give the same Nostr identity back. The
settings are kept in `localStorage`, so they survive a reload even if the host only
sets them once. Needs a `@sigport/core` with the `rpId` option.

The demo's `/passkey` route is that panel (domain, salt, info, prompt name, and
the `/.well-known/webauthn` file to copy). The file itself is static
(`public/.well-known/webauthn` here), because it must be served from the domain
that owns the passkey — not from the site asking for it.

## Two sign-ins on one page

Every store-bound component takes `scope`, a plain string that names its session —
`default` when omitted. Two cards with different scopes hold two accounts and
never see each other's state (verified: signing into one leaves the other on its
list, and the two keys differ):

```tsx
<SigportLogin scope="work" appName="Work" />
<SigportLogin scope="play" appName="Play" />
```

`scope` reaches the components that render inside the card too, so nothing is
threaded by hand. Outside the card, `useSigport(scope)` reads that scope and
`session(scope)` reaches its session; `setAppName(name, scope)` names a scope
before its first render. A scope lives in module memory for the life of the page —
remembered accounts belong to `@sigport/core`, not to the scope — and the scope
is a string prop precisely because a session (a class instance) cannot survive
Qwik's serialization.

## Making it yours

Nothing is forked to restyle the card. Every component takes a `class` merged
after its defaults (`cx`, also exported), a `labels` bag merged over the copy, and
`SigportLogin`/`SigportProviders` take `relays`:

```tsx
<SigportLogin
  appName="My app"
  class="ring-2 ring-link"
  relays={['wss://relay.example']}
  labels={{
    guest: 'Enter anonymously',
    scan: 'Pair a signer app',
    scanNote: 'any NIP-46 app',
    back: 'Go back',
  }}
  onAccount$={$((pubkey) => (store.pubkey = pubkey))}
/>
```

Copy keys live in one map per component — `OPTION_LABELS` (row ids, `scan`,
`scanNote`), `PAIRING_LABELS` (`scan`, `approve`, `open`, `copy`, `catalog`,
`waiting`, `retry`, `back`), `SCREEN_LABELS` (`catalog`, `unlock`, `back`),
`SIGNIN_LABELS` (`loading`, `otherWays`, `catalog`), `VIEW_LABELS` (`back`),
`ERROR_LABELS` (`dismiss`) — all exported, so a translation is a plain object
and no component has to change.

## `Show`

`@builder.io/qwik` 1.x has no conditional branch — the ternary is the only form,
and it loses two things. `Show` is Qwik 2's component, here on 1.x, with its API
unchanged:

```tsx
import { Show } from '@jemartel01/sigport-qwik';

<Show
  when$={() => view.value.pairing}
  then$={(pairing) => <SigportPairingPanel uri={pairing?.uri ?? ''} />}
  else$={() => <p>Connecting to a relay…</p>}
/>;
```

- `when$` runs inside `track(...)` in a task, so the branch follows the store —
  a ternary inside one component compiled to a toggle that only re-evaluated
  nullishness, and Back left the panel on screen.
- Its **return value** is passed to `then$` / `else$`, so the branch never reads
  the store a second time: no crash when a guard passes and the value goes null
  before the body's inlined read runs.
- Omit `else$` to render nothing.
- The value must be JSON — a class instance cannot cross a store.

## Custom UI

Everything is exported if you want your own layout:

| Export                                                        | What it is                                                         |
| ------------------------------------------------------------- | ------------------------------------------------------------------ |
| `SigportLogin`                                                | the card (four rows + QR), reachable accounts through `onAccount$` |
| `SigportSignIn`                                               | every row the store planned, "Other ways" included                 |
| `SigportProviders`                                            | the card shell; switches list ⇄ screens through `Show`             |
| `Show`                                                        | Qwik 2's reactive branch, for Qwik 1: `when$`, `then$`, `else$`    |
| `SigportOptions`                                              | the card's buttons                                                 |
| `SigportScreens`                                              | every non-list screen                                              |
| `SigportPairingPanel`                                         | the code, the QR, the deep link                                    |
| `SigportViewScreen`                                           | one adapter's screen                                               |
| `SigportButton` / `SigportRow` / `SigportError` / `SigportQr` | primitives                                                         |
| `useSigport()`                                                | plain-JSON state for the app                                       |
| `session()`, `setAppName()`                                   | the store, and the name a signer prompt shows                      |
| `PAIRING_RELAYS`                                              | relays a pairing goes through, in order                            |

## Rules it is built on

These are Qwik's, and each one is a page that used to break:

1. **No class instance in a signal or the store.** Accounts wrap signers; Qwik
   drops them from serialized state silently, and every click dies. `useSigport`
   reduces the session to strings and booleans.
2. **No nullable store read inside JSX.** JSX is evaluated in a later pass than
   the guard that built it, so `pairing.value.uri` throws once a phone approves.
   Only non-nullable computed signals and primitives reach the JSX.
3. **Conditional UI switches on a prop, not on a signal read in JSX.**
   `{flag ? <A/> : <B/>}` compiles to a toggle that only re-evaluates
   nullishness, so Back would leave the panel on screen.
4. **A signal written inside a QRL does not re-render its own JSX.** The theme
   toggle swaps icons in CSS for that reason.

## Publishing

The package ships its TypeScript source, which is the Qwik library convention:
the host app's Qwik optimizer transforms the components and their `$` together,
so everything stays resumable. That is also why it must appear as a Qwik root
(its `qwik` field) rather than as pre-built JavaScript.

```bash
npm pack --dry-run    # what goes in the tarball
npm publish
```

Live on npm as `@jemartel01/sigport-qwik@0.1.0`.
