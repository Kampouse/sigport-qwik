import {
  $,
  component$,
  useComputed$,
  useSignal,
  useVisibleTask$,
  type PropFunction,
} from '@builder.io/qwik';
import { sigport } from '~/lib/sigport';
import { useSigport } from '~/lib/use-sigport';
import { SigportButton } from './sigport-button';
import { SigportError } from './sigport-error';
import { SigportViewScreen } from './sigport-view-screen';
import { SigportQr } from './sigport-qr';
import { PAIRING_RELAYS } from '~/lib/relays';

export interface SigportScreensProps {
  /** Called with the public key after a screen signs someone in. */
  onAccount$?: PropFunction<(pubkey: string) => void>;
}

/**
 * Every screen of the store except the list: an adapter's own view, the signer
 * app catalog, the unlock prompt, and a pairing in progress.
 *
 * This is the part that makes passkey and "create a local identity" work —
 * `choose('passkey')` does not sign in, it opens a view with fields and
 * buttons that have to be drawn and run through `sigport.run`.
 */
export const SigportScreens = component$<SigportScreensProps>((props) => {
  const { view, catalog, screenView } = useSigport();
  const failure = useSignal('');

  const back = $(() => {
    failure.value = '';
    sigport.back();
  });

  /** Run an adapter action with whatever is typed in its fields. */
  const run = $(async (actionId: string) => {
    failure.value = '';
    const values: Record<string, string> = {};
    document
      .querySelectorAll<HTMLInputElement>('[data-sigport-field] input')
      .forEach((input) => {
        values[input.name] = input.value;
      });

    try {
      await sigport.run(actionId, values);
      const pubkey = sigport.manager.active?.pubkey ?? '';
      if (pubkey && props.onAccount$) await props.onAccount$(pubkey);
    } catch (error) {
      failure.value = `${actionId} failed: ${(error as Error)?.message ?? String(error)}`;
    }
  });

  /** Unlock a remembered passkey or password account. */
  const unlock = $(async (pubkey: string) => {
    failure.value = '';
    const account = sigport
      .getState()
      .accounts.find((candidate) => candidate.pubkey === pubkey);
    if (!account) {
      failure.value = `no remembered account for ${pubkey.slice(0, 12)}…`;
      return;
    }
    try {
      await sigport.resume(account);
    } catch (error) {
      failure.value = `unlock failed: ${(error as Error)?.message ?? String(error)}`;
    }
  });

  /** Catalog rows start a NIP-46 pairing; download rows go to the app's page. */
  const pair = $(async () => {
    failure.value = '';
    try {
      await sigport.choose('remote');
    } catch (error) {
      failure.value = `pairing failed: ${(error as Error)?.message ?? String(error)}`;
    }
  });

  /** Another code through the relays that answer; no relay picker in the UI. */
  const retryPair = $(async () => {
    failure.value = '';
    try {
      await sigport.setPairingRelays(PAIRING_RELAYS);
    } catch (error) {
      failure.value = `pairing failed: ${(error as Error)?.message ?? String(error)}`;
    }
  });

  // A phone cannot scan its own screen: it needs the deep link, not a QR.
  const touch = useSignal(false);

  useVisibleTask$(
    ({ cleanup }) => {
      const query = window.matchMedia('(pointer: coarse)');
      touch.value = query.matches;
      const onChange = () => {
        touch.value = query.matches;
      };
      query.addEventListener('change', onChange);
      cleanup(() => query.removeEventListener('change', onChange));
    },
    { strategy: 'document-ready' },
  );

  const pairing = useComputed$(() => view.value.pairing);

  /** A faint text link: the one non-button affordance Vercel allows itself. */
  const link = [
    'mt-3 inline-block cursor-pointer border-0 bg-transparent p-0 text-xs',
    'text-neutral-500 underline underline-offset-2 hover:text-black',
    'dark:text-neutral-400 dark:hover:text-white',
  ].join(' ');
  const note = 'mt-3 text-xs text-neutral-500 dark:text-neutral-400';

  return (
    <>
      {screenView.value && (
        <SigportViewScreen view={screenView.value} onRun$={run} onBack$={back} />
      )}

      {view.value.screen === 'catalog' && (
        <div class="mt-1">
          <p class={note}>Signer apps — the key stays on your phone</p>
          {catalog.value.shown.map((app) =>
            app.link === 'download' ? (
              <a
                key={app.id}
                class={link}
                href={app.href}
                target="_blank"
                rel="noreferrer noopener"
              >
                Get {app.name}
                <small class="ml-1.5 text-[11px] text-neutral-500">
                  {app.platforms}
                </small>
              </a>
            ) : (
              <SigportButton
                key={app.id}
                label={`Pair with ${app.name}`}
                note={app.platforms}
                onClick$={pair}
              />
            ),
          )}
          <SigportButton label="Back" onClick$={back} />
        </div>
      )}

      {view.value.screen === 'unlock' && (
        <div class="mt-1">
          <p class={note}>This account needs unlocking before it can sign</p>
          <SigportButton
            label="Unlock"
            primary
            onClick$={() => unlock(view.value.screenAccount ?? '')}
          />
          <SigportButton label="Back" onClick$={back} />
        </div>
      )}

      {pairing.value && (
        <div class="mt-1">
          {pairing.value.uri ? (
            <>
              {!touch.value && (
                <>
                  <SigportQr
                    value={pairing.value.uri}
                    class="mx-auto mb-4 block rounded-lg border border-neutral-200 bg-white p-2 dark:border-neutral-800"
                  />
                  <p class={note}>
                    Scan with Primal, Clave, Amber or Nsec.app
                  </p>
                </>
              )}

              {/* A real anchor, not `location.href =`: iOS only opens an
                  installed app from a direct tap on a custom-scheme link. */}
              <a
                class="mt-2 flex min-h-10 w-full items-center justify-center gap-2.5 rounded-lg border border-transparent bg-black px-3 py-1.5 text-center text-sm font-medium text-white no-underline transition hover:opacity-85 active:scale-[0.995] dark:bg-white dark:text-black"
                href={pairing.value.uri}
              >
                Open the signer app
              </a>

              <p class={note}>
                {touch.value
                  ? 'Approve there — the key never leaves the app'
                  : 'or copy the code into the app'}
              </p>
              <a
                class="mt-2.5 block break-all rounded-lg border border-neutral-200 px-3 py-2.5 font-mono text-[11px] leading-snug text-neutral-500 no-underline hover:border-neutral-400 dark:border-neutral-800 dark:text-neutral-400"
                href={pairing.value.uri}
              >
                <code>{pairing.value.uri}</code>
              </a>

              <button
                type="button"
                class={link}
                onClick$={() => sigport.openCatalog('remote')}
              >
                Which apps can scan this?
              </button>
            </>
          ) : (
            <>
              <p class={note}>Connecting to a relay…</p>
              <SigportButton label="Try again" onClick$={retryPair} />
            </>
          )}
          <SigportButton label="Back" onClick$={back} />
        </div>
      )}

      {failure.value && (
        <SigportError
          message={failure.value}
          onDismiss$={$(() => (failure.value = ''))}
        />
      )}

      {view.value.error && (
        <SigportError
          message={view.value.error}
          onDismiss$={$(() => sigport.dismissError())}
        />
      )}
    </>
  );
});
