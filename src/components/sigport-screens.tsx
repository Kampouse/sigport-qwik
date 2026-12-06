import { $, component$, useComputed$, useSignal, type PropFunction } from '@builder.io/qwik';
import { sigport } from '~/lib/sigport';
import { useSigport } from '~/lib/use-sigport';
import { SigportButton } from './sigport-button';
import { SigportViewScreen } from './sigport-view-screen';
import { SigportQr } from './sigport-qr';
import { SigportRelays } from './sigport-relays';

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
      .querySelectorAll<HTMLInputElement>('.sigport-view-field input')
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

  /** Re-pair through one relay when the current set never answers. */
  const useRelay = $(async (url: string) => {
    failure.value = '';
    try {
      await sigport.setPairingRelays([url]);
      // A remembered relay only takes effect on the NEXT code, so restart it.
      sigport.back();
      await sigport.choose('remote');
    } catch (error) {
      failure.value = `relay switch failed: ${(error as Error)?.message ?? String(error)}`;
    }
  });

  const pairing = useComputed$(() => view.value.pairing);

  return (
    <>
      {screenView.value && (
        <SigportViewScreen view={screenView.value} onRun$={run} onBack$={back} />
      )}

      {view.value.screen === 'catalog' && (
        <div class="sigport-catalog">
          <p class="sigport-note">Signer apps — the key stays on your phone</p>
          {catalog.value.shown.map((app) =>
            app.link === 'download' ? (
              <a
                key={app.id}
                class="sigport-catalog-link"
                href={app.href}
                target="_blank"
                rel="noreferrer noopener"
              >
                Get {app.name} <small>{app.platforms}</small>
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
        <div class="sigport-unlock">
          <p class="sigport-note">This account needs unlocking before it can sign</p>
          <SigportButton
            label="Unlock"
            primary
            onClick$={() => unlock(view.value.screenAccount ?? '')}
          />
          <SigportButton label="Back" onClick$={back} />
        </div>
      )}

      {pairing.value && (
        <div class="sigport-pairing">
          {pairing.value.uri ? (
            <>
              <SigportQr value={pairing.value.uri} />
              <p class="sigport-note">Scan with Primal, Clave, Amber or Nsec.app</p>
              <SigportButton
                label="Open the signer app"
                primary
                onClick$={() => (window.location.href = pairing.value!.uri!)}
              />
              <p class="sigport-note">or copy the code into the app</p>
              <a class="sigport-uri" href={pairing.value.uri}>
                <code>{pairing.value.uri}</code>
              </a>
              <SigportRelays onUse$={useRelay} />

              <button
                type="button"
                class="sigport-catalog-open"
                onClick$={() => sigport.openCatalog('remote')}
              >
                Which apps can scan this?
              </button>
            </>
          ) : (
            <>
              <p class="sigport-note">Waiting for a relay to answer…</p>
              <ul class="sigport-checks">
                {pairing.value.checks.map((check) => (
                  <li key={check.url} data-status={check.status}>
                    {check.url.replace(/^wss:\/\//, "")} — {check.status}
                  </li>
                ))}
              </ul>
              <SigportRelays onUse$={useRelay} />
            </>
          )}
          <SigportButton label="Back" onClick$={back} />
        </div>
      )}

      {failure.value && (
        <p class="sigport-error" role="alert">
          {failure.value}
          <button type="button" onClick$={() => (failure.value = '')}>
            Dismiss
          </button>
        </p>
      )}

      {view.value.error && (
        <p class="sigport-error" role="alert">
          {view.value.error}
          <button type="button" onClick$={() => sigport.dismissError()}>
            Dismiss
          </button>
        </p>
      )}
    </>
  );
});
