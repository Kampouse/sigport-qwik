import { $, component$, useSignal } from '@builder.io/qwik';
import {
  SigportButton,
  SigportError,
  SigportQr,
  SigportRow,
} from '@jemartel01/sigport-qwik';

/** Primitives, with no session anywhere on the page. */
export default component$(() => {
  const clicked = useSignal(0);

  return (
    <main class="mx-auto mt-22 w-[380px] max-w-full px-4">
      <h1 class="mb-4 text-2xl font-semibold">Primitives alone</h1>
      <SigportRow
        row={{
          id: 'demo',
          label: 'A row from your own data',
          note: 'no store involved',
          enabled: true,
        }}
        busy={false}
        onChoose$={$((id: string) => (clicked.value = id.length))}
      />
      <SigportButton
        label={`Clicked ${clicked.value}`}
        onClick$={$(() => clicked.value++)}
      />
      <SigportError
        message="An error you render yourself"
        onDismiss$={$((): void => undefined)}
      />
      <SigportQr value="nostrconnect://example" size={160} class="mt-4" />
    </main>
  );
});
