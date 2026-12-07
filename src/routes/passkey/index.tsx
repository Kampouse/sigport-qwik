import { component$, useSignal, useVisibleTask$ } from '@builder.io/qwik';
import {
  createPasskeyAccount,
  usePasskeyAccount,
} from '@sigport/core/adapters/passkey';
import { DEFAULT_SCOPE, setPasskey } from '@jemartel01/sigport-qwik';

const DEFAULTS = {
  salt: 'sigport passkey identity v1',
  info: 'sigport secp256k1 key v1',
  rpName: 'Sigport',
};

const SAVED = 'sigport.passkey.' + DEFAULT_SCOPE;

export default component$(() => {
  const rpId = useSignal('');
  const salt = useSignal(DEFAULTS.salt);
  const info = useSignal(DEFAULTS.info);
  const rpName = useSignal(DEFAULTS.rpName);
  const origin = useSignal('');
  const made = useSignal('');
  const reused = useSignal('');

  // The form reads what `setPasskey` saved last time; the document is the only
  // place `localStorage` exists, and SSG has none.
  // eslint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(
    () => {
      origin.value = location.origin;
      const raw = localStorage.getItem(SAVED);
      if (!raw) return;
      try {
        const saved = JSON.parse(raw);
        rpId.value = saved.rpId ?? '';
        salt.value = saved.salt;
        info.value = saved.info;
        rpName.value = saved.rpName;
      } catch {
        // A half-written entry is ignored; the defaults stand.
      }
    },
    { strategy: 'document-ready' },
  );

  const wellKnown = JSON.stringify(
    { origins: [origin.value || 'this origin'] },
    null,
    2,
  );

  return (
    <main class="mx-auto mt-16 flex w-[420px] max-w-full flex-col gap-3 px-4">
      <h1 class="text-2xl font-semibold">Passkey settings</h1>
      <p class="text-xs text-muted-foreground">
        The domain a passkey belongs to, and how its secret becomes a key. The
        card on this site uses these for every sign-in.
      </p>
      <label class="text-xs">
        Domain (rpId)
        <input
          id="rpId"
          class="mt-1 w-full rounded border px-2 py-1.5"
          placeholder="jematel.dev"
          value={rpId.value}
          onInput$={(_, el) => (rpId.value = el.value)}
        />
      </label>
      <label class="text-xs">
        Salt — changing it changes every key
        <input
          id="salt"
          class="mt-1 w-full rounded border px-2 py-1.5"
          value={salt.value}
          onInput$={(_, el) => (salt.value = el.value)}
        />
      </label>
      <label class="text-xs">
        Info — the HKDF info
        <input
          id="info"
          class="mt-1 w-full rounded border px-2 py-1.5"
          value={info.value}
          onInput$={(_, el) => (info.value = el.value)}
        />
      </label>
      <label class="text-xs">
        Name in the signer prompt
        <input
          id="rpName"
          class="mt-1 w-full rounded border px-2 py-1.5"
          value={rpName.value}
          onInput$={(_, el) => (rpName.value = el.value)}
        />
      </label>
      <button
        id="save"
        class="rounded border px-3 py-2"
        onClick$={() => {
          const derivation = {
            salt: salt.value,
            info: info.value,
            rpName: rpName.value,
            rpId: rpId.value || undefined,
          };
          setPasskey(derivation);
          made.value = '';
          reused.value = '';
        }}
      >
        save
      </button>
      <button
        id="create"
        class="rounded border px-3 py-2"
        onClick$={async () => {
          try {
            const account = await createPasskeyAccount(
              'probe',
              navigator.credentials,
              {
                salt: salt.value,
                info: info.value,
                rpName: rpName.value,
                rpId: rpId.value || undefined,
              },
            );
            made.value = account.pubkey;
          } catch (error) {
            made.value = `error: ${(error as Error).message}`;
          }
        }}
      >
        make a passkey
      </button>
      <output id="made">{made.value}</output>
      <button
        id="reuse"
        class="rounded border px-3 py-2"
        onClick$={async () => {
          try {
            const account = await usePasskeyAccount(navigator.credentials, {
              salt: salt.value,
              info: info.value,
              rpName: rpName.value,
              rpId: rpId.value || undefined,
            });
            reused.value = account.pubkey;
          } catch (error) {
            reused.value = `error: ${(error as Error).message}`;
          }
        }}
      >
        sign in with it
      </button>
      <output id="reused">{reused.value}</output>
      <p class="mt-2 text-[11px] text-muted-foreground">
        The domain that owns the passkey serves this at
        <code class="mx-1">/.well-known/webauthn</code> so this origin may use
        it:
      </p>
      <pre
        id="wellKnown"
        class="overflow-x-auto rounded bg-neutral-900 p-2 text-[11px]"
      >
        {wellKnown}
      </pre>
    </main>
  );
});
