import { $, component$, useSignal } from '@builder.io/qwik';
import { SigportProviders } from '@jemartel01/sigport-qwik';

/**
 * The same card, restyled and reworded from the outside: a `class` merged into
 * its `<section>`, and `labels` over the copy. No fork, no copied CSS.
 */
export default component$(() => {
  const pubkey = useSignal('');

  return (
    <main class="mx-auto mt-22 w-[380px] max-w-full px-4">
      <h1 class="mb-4 text-2xl font-semibold">Custom card</h1>
      <SigportProviders
        title="Sign in to Custom"
        class="ring-2 ring-link"
        labels={{
          guest: 'Enter anonymously',
          scan: 'Pair a signer app',
          scanNote: 'any NIP-46 app',
          back: 'Go back',
        }}
        onAccount$={$((key) => {
          pubkey.value = key;
        })}
      />
      {pubkey.value && (
        <p class="mt-3 text-xs text-muted-foreground">
          Signed in as {pubkey.value.slice(0, 10)}…
        </p>
      )}
    </main>
  );
});
