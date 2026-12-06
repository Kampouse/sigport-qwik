/**
 * `@jemartel01/sigport-qwik` — Nostr sign-in for Qwik, on the raw `@sigport/core` API.
 *
 * One component does the whole thing:
 *
 * ```tsx
 * const { view } = useSigport();
 *
 * <SigportLogin
 *   appName="My app"
 *   onAccount$={$((pubkey) => (store.pubkey = pubkey))}
 * />
 * ```
 *
 * `useSigport()` gives the plain-JSON state for a signed-in line or custom UI,
 * and `session()` is the store itself, for `signOut()` and the account manager.
 */
export { SigportLogin, type SigportLoginProps } from './login';
export {
  SigportSignIn,
  type SigportSignInProps,
} from './components/sigport-signin';
export { SigportProviders } from './components/sigport-providers';
export {
  SigportOptions,
  type SigportOptionsProps,
} from './components/sigport-options';
export {
  SigportScreens,
  type SigportScreensProps,
} from './components/sigport-screens';
export {
  SigportPairingPanel,
  type SigportPairingProps,
} from './components/sigport-pairing';
export {
  SigportViewScreen,
  type SigportViewScreenProps,
} from './components/sigport-view-screen';
export {
  SigportButton,
  type SigportButtonProps,
} from './components/sigport-button';
export { SigportRow, type SigportRowProps } from './components/sigport-row';
export {
  SigportError,
  type SigportErrorProps,
} from './components/sigport-error';
export { SigportQr, type SigportQrProps } from './components/sigport-qr';
export { session, setAppName } from './session';
export {
  useSigport,
  waitForPairingUri,
  type SigportCatalog,
  type SigportPairing,
  type SigportScreenView,
  type SigportView,
} from './use-sigport';
export { Show, type ShowProps } from './components/show';
export { PAIRING_RELAYS } from './relays';
