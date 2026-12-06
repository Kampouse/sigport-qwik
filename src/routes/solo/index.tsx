import { component$ } from '@builder.io/qwik';
import { SigportOptions, useSigport } from '@jemartel01/sigport-qwik';

/** `SigportOptions` on its own — no `SigportProviders`, no card. */
export default component$(() => {
  const { view } = useSigport();

  return (
    <main class="mx-auto mt-22 w-[380px] max-w-full px-4">
      <h1 class="mb-4 text-2xl font-semibold">Options alone</h1>
      <SigportOptions ids={['guest', 'local']} />
      <p class="mt-3 text-xs text-muted-foreground">
        pubkey:{' '}
        {view.value.activePubkey
          ? view.value.activePubkey.slice(0, 10)
          : 'none'}
      </p>
    </main>
  );
});
