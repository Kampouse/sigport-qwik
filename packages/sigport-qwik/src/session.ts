import { createSigport, type Sigport } from '@sigport/core';
import { all, type PasskeyOptions } from '@sigport/core/all';

/** The scope an unwrapped component reads: the page's one sign-in. */
export const DEFAULT_SCOPE = 'default';

/**
 * Sessions by scope, created on first use.
 *
 * A session cannot live in a prop or a Qwik context: it holds applesauce's
 * account manager and every adapter, and Qwik drops class instances from
 * serialized state silently — the page renders and every click dies. Module scope
 * is safe because Qwik re-evaluates the module after resumability and this is
 * the same object either way.
 *
 * A Map, not one `let`: a card with `scope="second"` must not sign into the
 * first card's account. The scope is a plain string prop, so it survives
 * serialization; the instance never crosses.
 */
const instances = new Map<string, Sigport>();

/** How each scope introduces itself in a signer app's prompt. */
const appNames = new Map<string, string>();

/** What each scope's passkey adapter is told: the domain, and how a secret becomes a key. */
const passkeys = new Map<string, PasskeyOptions>();

/** Where `setPasskey` is kept for the next page load. */
const STORAGE = 'sigport.passkey.';

/** A scope's saved passkey settings, when the host called `setPasskey` before. */
const savedPasskey = (scope: string): PasskeyOptions | undefined => {
  if (typeof localStorage === 'undefined') return undefined;
  const raw = localStorage.getItem(STORAGE + scope);
  if (!raw) return undefined;
  try {
    return JSON.parse(raw) as PasskeyOptions;
  } catch {
    return undefined;
  }
};

/**
 * Names a scope for the signer prompt. Call it before that scope's first
 * `session()` — the name is fixed when the session is created.
 */
export const setAppName = (name: string, scope = DEFAULT_SCOPE): void => {
  appNames.set(scope, name);
};

/**
 * Points a scope's passkey sign-in at the domain its passkeys belong to.
 *
 * A passkey is only offered to the site it was made on, so a card on another of
 * your domains must name that one — and the domain must list this origin in
 * `https://{rpId}/.well-known/webauthn`. Call it before the scope's first
 * `session()`: the adapter is built once.
 */
export const setPasskey = (
  options: PasskeyOptions,
  scope = DEFAULT_SCOPE,
): void => {
  passkeys.set(scope, options);
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(STORAGE + scope, JSON.stringify(options));
  }
};

/** The session for a scope, created with the app name it was given. */
export const session = (scope = DEFAULT_SCOPE): Sigport => {
  let instance = instances.get(scope);
  if (!instance) {
    instance = createSigport({
      adapters: all({ passkey: passkeys.get(scope) ?? savedPasskey(scope) }),
      app: { name: appNames.get(scope) ?? 'Nostr' },
    });
    instances.set(scope, instance);
    // Console handles, not app state: the UI reads `useSigport()`. Without
    // them a QR or relay problem can only be diagnosed by reading the DOM.
    if (typeof window !== 'undefined') {
      window.__sigScopes ??= {};
      window.__sigScopes[scope] = instance;
      if (scope === DEFAULT_SCOPE) window.__sig = instance;
    }
  }
  return instance;
};

declare global {
  interface Window {
    /** `__sig` in the console: the default scope's live session. */
    __sig?: Sigport;
    /** `__sigScopes` in the console: every scope's session, by id. */
    __sigScopes?: Record<string, Sigport>;
  }
}
