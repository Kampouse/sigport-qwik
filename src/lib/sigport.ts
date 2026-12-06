import { createSigport } from '@sigport/core';
import { all } from '@sigport/core/all';

/**
 * ONE session for the whole app, created at import.
 *
 * Qwik re-evaluates modules on the client after resumability, so the store never
 * lives in `useStore` or a prop: it holds class instances and adapters, which the
 * serializer drops silently. Everything that crosses into JSX is plain JSON.
 */
export const sigport = createSigport({
  adapters: all(),
  app: { name: 'Sigport' },
  // `localStorage` by default: remembered accounts survive a reload.
});

declare global {
  interface Window {
    /** `__sig` in the console: the live session, for debugging only. */
    __sig?: typeof sigport;
  }
}

// A console handle, not app state: the UI reads `useSigport()`. Without it a
// QR or relay problem can only be diagnosed by reading the DOM.
if (typeof window !== 'undefined') window.__sig = sigport;
