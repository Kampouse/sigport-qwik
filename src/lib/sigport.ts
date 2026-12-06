import { createSigport } from '@sigport/core';
import { all } from '@sigport/core/all';
import { PAIRING_RELAYS } from './relays';

/**
 * ONE session for the whole app, created at import.
 *
 * Qwik re-evaluates modules on the client after resumability, so the store never
 * lives in `useStore` or a prop: it holds class instances and adapters, which the
 * serializer drops silently. Everything that crosses into JSX is plain JSON.
 */
export const sigport = createSigport({
  adapters: all(),
  app: { name: 'Links' },
  // `localStorage` by default: remembered accounts survive a reload.
});

/**
 * Pair through relays that actually answer a WebSocket from this page.
 *
 * `setPairingRelays` also makes a fresh code, so on the server (where there is no
 * pairing yet) a rejected call is harmless. The adapter default includes two
 * relays that can time out for good on a filtered network — that is the "waiting
 * for a relay to answer" state with no QR to scan.
 */
if (typeof window !== 'undefined') {
  sigport.setPairingRelays(PAIRING_RELAYS).catch(() => {
    // A blocked relay set is not fatal: the pairing screen lists the checks.
  });
}
