import { createSigport, type Sigport } from '@sigport/core';
import { all } from '@sigport/core/all';

/**
 * The one session, created on first use.
 *
 * It cannot live in a prop or a Qwik context: it holds applesauce's account
 * manager and every adapter, and Qwik drops class instances from serialized
 * state silently — the page renders and every click dies. A module-scope
 * singleton is safe because Qwik re-evaluates the module after resumability and
 * this is the same object either way.
 */
let instance: Sigport | null = null;

/** How the app introduces itself in a signer app's prompt. First render wins. */
let appName = 'Nostr';

/**
 * Names the session for the signer prompt. Call it before the first
 * `session()` — the name is fixed when the session is created.
 */
export const setAppName = (name: string): void => {
  appName = name;
};

/** The session, created with the app name the first component asked for. */
export const session = (): Sigport => {
  if (!instance) {
    instance = createSigport({ adapters: all(), app: { name: appName } });
    // A console handle, not app state: the UI reads `useSigport()`. Without it
    // a QR or relay problem can only be diagnosed by reading the DOM.
    if (typeof window !== 'undefined') window.__sig = instance;
  }
  return instance;
};

declare global {
  interface Window {
    /** `__sig` in the console: the live session, for debugging only. */
    __sig?: Sigport;
  }
}
