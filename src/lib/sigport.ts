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
  app: { name: 'Links' },
  // `localStorage` by default: remembered accounts survive a reload.
});

// TEMP debug hook: lets a probe read the store from the console.
if (typeof window !== 'undefined') (window as any).__sig = sigport;
