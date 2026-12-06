import { $, component$, type PropFunction } from '@builder.io/qwik';
import { sigport } from '~/lib/sigport';
import { SigportProviders } from './sigport-providers';

export interface AccountGateProps {
  /** Empty until someone signs in. */
  pubkey: string;
  /** Optional: only if the app needs to persist the key elsewhere. */
  onAccount$?: PropFunction<(pubkey: string) => void>;
}

/**
 * Switch on a PROP, not on a signal read inside JSX.
 *
 * `{sig.value ? <A/> : <B/>}` compiles to a Qwik toggle that only re-evaluates
 * nullishness, so an empty string never flips it. A component re-renders whole
 * when its prop changes, and a prop is plain JSON.
 *
 * The signed-in branch carries its own sign-out: once `pubkey` is set the card
 * is gone, so the card's own button would be unreachable.
 */
export const AccountGate = component$<AccountGateProps>((props) => {
  const signOut = $(() => sigport.signOut());

  if (props.pubkey) {
    return (
      <div class="signed-in-row">
        <p class="signed-in">
          Signed in as <code>{props.pubkey.slice(0, 16)}…</code>
        </p>
        <button type="button" class="sigport-signout" onClick$={signOut}>
          Sign out
        </button>
      </div>
    );
  }

  return <SigportProviders title="Sign in" onAccount$={props.onAccount$} />;
});
