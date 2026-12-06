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
      <div class="mt-4 flex items-center justify-between gap-3 rounded-[10px] border border-neutral-200 px-3.5 py-3 text-[13px] dark:border-neutral-800">
        <p class="m-0 min-w-0">
          Signed in as{' '}
          <code class="font-mono text-xs text-neutral-500 dark:text-neutral-400">
            {props.pubkey.slice(0, 16)}…
          </code>
        </p>
        <button
          type="button"
          class="shrink-0 cursor-pointer rounded-md border border-neutral-200 bg-transparent px-2.5 py-1.5 text-xs text-black hover:bg-neutral-50 dark:border-neutral-800 dark:text-white dark:hover:bg-neutral-900"
          onClick$={signOut}
        >
          Sign out
        </button>
      </div>
    );
  }

  return <SigportProviders title="Sign in" onAccount$={props.onAccount$} />;
});
