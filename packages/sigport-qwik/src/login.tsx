import { component$, type PropFunction } from '@builder.io/qwik';
import { setAppName } from './session';
import { DEFAULT_SCOPE } from './session';
import { SigportProviders } from './components/sigport-providers';

export interface SigportLoginProps {
  /** How a signer app names this site. The first render wins. */
  appName?: string;
  /** Heading above the card. */
  title?: string;
  /** Row ids to offer, in this order. */
  ids?: readonly string[];
  /** Relays a pairing goes through; `PAIRING_RELAYS` by default. */
  relays?: readonly string[];
  /** Merged into the card. */
  class?: string;
  /** Copy overrides — see `OPTION_LABELS`, `PAIRING_LABELS`, `SCREEN_LABELS`. */
  labels?: Partial<Record<string, string>>;
  /** Which session this card signs into; `default` when omitted. */
  scope?: string;
  /** Called with the public key of the account that signed in. */
  onAccount$?: PropFunction<(pubkey: string) => void>;
}

/**
 * The whole sign-in card: four rows and one "Scan a QR code", with every
 * screen a passkey, a local identity, an unlock or a pairing needs.
 *
 * ```tsx
 * <SigportLogin appName="My app" onAccount$={$((pubkey) => store.pubkey = pubkey)} />
 * ```
 *
 * It is rendered only while signed out — the host app owns the signed-in line,
 * because only it knows what to do with the key.
 */
export const SigportLogin = component$<SigportLoginProps>((props) => {
  setAppName(props.appName ?? 'Nostr', props.scope ?? DEFAULT_SCOPE);

  return (
    <SigportProviders
      title={props.title}
      ids={props.ids}
      relays={props.relays}
      class={props.class}
      labels={props.labels}
      scope={props.scope ?? DEFAULT_SCOPE}
      onAccount$={props.onAccount$}
    />
  );
});
