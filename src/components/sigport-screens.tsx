import { $, component$, useSignal, type PropFunction } from '@builder.io/qwik';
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
  const { view, catalog, pairingUri, pairingWaiting, hasPairing, screen, hasScreen } =
    useSigport();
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

  // Only NON-NULLABLE computed reads reach the JSX. A local derived from the
  // store (`const code = state.pairing`) is turned back into a lazy getter over
  // the raw read by the optimizer — `i(l => l.pairing.uri, [e])` — which threw
  // `l.pairing is null` when the phone approved. `pairingUri.value` is a string.
  const state = view.value;
  const viewScreen = screen.value;
  const apps = catalog.value;

  // Keyed, not positional: a fragment whose child count changes left the old
  // panel in the DOM, so `back()` and an approving phone both kept a screen on
  // screen that the store had already left.
  return (
    <div class="contents">
      {hasScreen.value && (
        <SigportViewScreen
          key="view"
          view={viewScreen}
          onRun$={run}
          onBack$={back}
        />
      )}

      {state.screen === 'catalog' && (
        <div key="catalog" class="mt-1">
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
        <div key="unlock" class="mt-1">
          <p class={NOTE}>This account needs unlocking before it can sign</p>
          <SigportButton
            label="Unlock"
            primary
            onClick$={() => unlock(state.screenAccount ?? '')}
          />
          <SigportButton label="Back" onClick$={back} />
        </div>
      )}

      {hasPairing.value && (
        <SigportPairingPanel
          key="pairing"
          uri={pairingUri.value}
          waiting={pairingWaiting.value}
          onBack$={back}
          onRetry$={retryPair}
          onCatalog$={openCatalog}
        />
      )}

      {failure.value && (
        <SigportError
          key="failure"
          message={failure.value}
          onDismiss$={$(() => (failure.value = ''))}
        />
      )}

      {state.error && (
        <SigportError
          key="error"
          message={state.error}
          onDismiss$={$(() => sigport.dismissError())}
        />
      )}
    </div>
  );
});
