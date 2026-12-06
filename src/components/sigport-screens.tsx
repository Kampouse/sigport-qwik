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
import { SigportPairingPanel } from './sigport-pairing';
import { SigportViewScreen } from './sigport-view-screen';
import { PAIRING_RELAYS } from '~/lib/relays';

export interface SigportScreensProps {
  /** Called with the public key after a screen signs someone in. */
  onAccount$?: PropFunction<(pubkey: string) => void>;
}

const NOTE = 'mt-3 text-xs text-neutral-500 dark:text-neutral-400';
const LINK =
  'mt-3 inline-block cursor-pointer border-0 bg-transparent p-0 text-xs text-neutral-500 underline underline-offset-2 hover:text-black dark:text-neutral-400 dark:hover:text-white';

/**
 * Every screen of the store except the list: an adapter's own view, the signer
 * app catalog, the unlock prompt, and a pairing in progress.
 *
 * This is the part that makes passkey and "create a local identity" work —
 * `choose('passkey')` does not sign in, it opens a view with fields and buttons
 * that have to be drawn and run through `sigport.run`.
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
  const startPairing = $(async () => {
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

  const openCatalog = $(() => sigport.openCatalog('remote'));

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

  // Read every field of the store ONCE, into a local, before any JSX exists.
  // A nullable read inside a JSX branch is evaluated after the guard passed:
  // approving on the phone set `pairing` to null between the two reads, and the
  // page died in `pairing.value.uri` — `QWIK ERROR can't access property
  // "uri", t.value is null`. Children are lazy thunks, the guard is not.
  const state = view.value;
  const code = pairing.value;
  const viewScreen = screenView.value;
  const apps = catalog.value;

  return (
    <>
      {viewScreen && (
        <SigportViewScreen view={viewScreen} onRun$={run} onBack$={back} />
      )}

      {state.screen === 'catalog' && (
        <div class="mt-1">
          <p class={NOTE}>Signer apps — the key stays on your phone</p>
          {apps.shown.map((app) =>
            app.link === 'download' ? (
              <a
                key={app.id}
                class={LINK}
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
                onClick$={startPairing}
              />
            ),
          )}
          <SigportButton label="Back" onClick$={back} />
        </div>
      )}

      {state.screen === 'unlock' && (
        <div class="mt-1">
          <p class={NOTE}>This account needs unlocking before it can sign</p>
          <SigportButton
            label="Unlock"
            primary
            onClick$={() => unlock(state.screenAccount ?? '')}
          />
          <SigportButton label="Back" onClick$={back} />
        </div>
      )}

      {code && (
        <SigportPairingPanel
          pairing={code}
          touch={touch.value}
          onBack$={back}
          onRetry$={retryPair}
          onCatalog$={openCatalog}
        />
      )}

      {failure.value && (
        <SigportError
          message={failure.value}
          onDismiss$={$(() => (failure.value = ''))}
        />
      )}

      {state.error && (
        <SigportError
          message={state.error}
          onDismiss$={$(() => sigport.dismissError())}
        />
      )}
    </>
  );
});
