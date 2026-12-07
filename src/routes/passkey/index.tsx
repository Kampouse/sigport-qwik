import { component$, useSignal, useVisibleTask$ } from '@builder.io/qwik';
import {
  createPasskeyAccount,
  usePasskeyAccount,
  type PasskeyDerivation,
} from '@sigport/core/adapters/passkey';

/**
 * A passkey on the parent domain: this page is `app.localhost`, the passkey is
 * made for `localhost`, so reaching it needs the `rpId` and a `get` WITHOUT it
 * must fail (nothing is registered for `app.localhost`).
 */
const DERIVATION: PasskeyDerivation = {
  salt: 'probe passkey v1',
  info: 'probe secp256k1 key v1',
  rpName: 'Probe',
  rpId: 'localhost',
};

export default component$(() => {
  const origin = useSignal('');
  const made = useSignal('');
  // The origin is only known in the browser; SSG has none.
  // eslint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(
    () => {
      origin.value = location.host;
    },
    { strategy: 'document-ready' },
  );
  const reused = useSignal('');
  const wrong = useSignal('');

  return (
    <main class="mx-auto mt-22 flex w-[380px] max-w-full flex-col gap-3 px-4">
      <h1 class="text-2xl font-semibold">Passkey rpId</h1>
      <p class="text-xs text-muted-foreground">
        origin {origin.value || 'this page'} · rpId {DERIVATION.rpId}
      </p>
      <button
        id="create"
        class="rounded border px-3 py-2"
        onClick$={async () => {
          try {
            const account = await createPasskeyAccount(
              'probe',
              navigator.credentials,
              DERIVATION,
            );
            made.value = account.pubkey;
          } catch (error) {
            made.value = `error: ${(error as Error).message}`;
          }
        }}
      >
        make a passkey for {DERIVATION.rpId}
      </button>
      <output id="made">{made.value}</output>
      <button
        id="reuse"
        class="rounded border px-3 py-2"
        onClick$={async () => {
          try {
            const account = await usePasskeyAccount(
              navigator.credentials,
              DERIVATION,
            );
            reused.value = account.pubkey;
          } catch (error) {
            reused.value = `error: ${(error as Error).message}`;
          }
        }}
      >
        use it again, same rpId
      </button>
      <output id="reused">{reused.value}</output>
      <button
        id="wrong"
        class="rounded border px-3 py-2"
        onClick$={async () => {
          try {
            // No rpId: the page's own domain, where nothing was registered.
            const answer = await navigator.credentials.get({
              publicKey: {
                challenge: crypto.getRandomValues(new Uint8Array(32)),
              },
            });
            wrong.value = answer
              ? 'unexpected: a credential came back'
              : 'unexpected: null';
          } catch (error) {
            wrong.value = `refused: ${(error as Error).name}`;
          }
        }}
      >
        ask without rpId (must fail)
      </button>
      <output id="wrong">{wrong.value}</output>
    </main>
  );
});
