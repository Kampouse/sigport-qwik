import { $, component$, type PropFunction } from '@builder.io/qwik';
import { SigportLogin, session } from '@jemartel01/sigport-qwik';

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
  const signOut = $(() => session().signOut());

  if (props.pubkey) {
    return (
      <div class="mt-4 flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-3.5 py-3 text-[13px] text-card-foreground">
        <p class="m-0 min-w-0">
          Signed in as{' '}
          <code class="font-mono text-xs text-muted-foreground">
            {props.pubkey.slice(0, 16)}…
          </code>
        </p>
        <button
          type="button"
          class="shrink-0 cursor-pointer rounded-md border border-border px-2.5 py-1.5 text-xs text-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
          onClick$={signOut}
        >
          Sign out
        </button>
      </div>
    );
  }

  return (
    <SigportLogin
      appName="Sigport"
      title="Sign in"
      onAccount$={props.onAccount$}
    />
  );
});
