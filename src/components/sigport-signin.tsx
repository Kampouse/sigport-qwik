import { $, component$, useComputed$, useSignal, type PropFunction } from '@builder.io/qwik';
import { sigport } from '~/lib/sigport';
import { useSigport, waitForPairingUri } from '~/lib/use-sigport';
import { SigportRow } from './sigport-row';

export interface SigportSignInProps {
  /** Heading above the list. */
  title?: string;
  /** The signed-in account's public key (hex) — plain JSON, never the account object. */
  onAccount$?: PropFunction<(pubkey: string) => void>;
}

/**
 * The sign-in panel, built on the raw Sigport API — no web components and no
 * framework binding package.
 *
 * Everything read from the store crosses into JSX as plain JSON (`SigportView`,
 * rows from `describeRows`, apps from `describeCatalog`); every click is a QRL
 * that runs a `sigport.*` action, which keeps the passkey/bunker prompt inside
 * a real user gesture. The session itself stays in the module singleton, so the
 * serializer never sees it.
 */
export const SigportSignIn = component$<SigportSignInProps>((props) => {
  const { view, rows, catalog, screenView } = useSigport();

  const detecting = useComputed$(() => view.value.status !== 'ready' && !view.value.pairing);
  const pairing = useComputed$(() => view.value.pairing);

  const failure = useSignal('');
  /** The app the pairing code is for, so its button can say "Open Primal". */
  const forApp = useSignal('');

  const choose = $(async (id: string) => {
    failure.value = '';
    try {
      await sigport.choose(id);

      // The account that just signed in is on applesauce's manager, not on
      // `state.accounts` — a guest/throwaway sign-in never lands there.
      const pubkey = sigport.manager.active?.pubkey ?? '';
      if (pubkey && props.onAccount$) {
        await props.onAccount$(pubkey);
      }
    } catch (error) {
      // Never swallow a sign-in failure: show the message verbatim.
      failure.value = `sign-in failed: ${(error as Error)?.message ?? String(error)}`;
    }
  });

  /**
   * Start a pairing and hand the `nostrconnect://` code to the app that is
   * installed on this device. `nostrconnect:` is the scheme signer apps register
   * for, so the tap opens Primal/Clave/Amber natively; the https pages in the
   * catalog are only for people who do not have the app yet.
   */
  const openInApp = $(async (appId: string, appName: string) => {
    failure.value = '';
    forApp.value = appName;
    try {
      await sigport.choose('remote');
      const uri = await waitForPairingUri();
      if (!uri) {
        failure.value =
          `No relay answered, so there is no pairing code for ${appName} yet. ` +
          'Open Back, then try again, or check the connection.';
        return;
      }
      // On a phone this leaves the page for the app; on a desktop nothing
      // handles the scheme, and the code below stays visible to copy.
      window.location.href = uri;
    } catch (error) {
      failure.value = `pairing failed: ${(error as Error)?.message ?? String(error)}`;
    }
  });

  const back = $(() => {
    failure.value = '';
    sigport.back();
  });

  /**
   * Run one of an adapter's actions (`Use my passkey`, `Make a new passkey`,
   * `Create`…) with the values typed into its fields.
   *
   * The fields are read from the form, not from a signal: an adapter's screen
   * changes as the store does, and an uncontrolled input always holds what the
   * person actually typed when the button is pressed.
   */
  const runAction = $(async (actionId: string) => {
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
      if (pubkey && props.onAccount$) {
        await props.onAccount$(pubkey);
      }
    } catch (error) {
      // A wrong password or a refused passkey is shown, never swallowed.
      failure.value = `${actionId} failed: ${(error as Error)?.message ?? String(error)}`;
    }
  });

  /** Unlock a remembered account that needs it (a passkey or a password). */
  const unlock = $(async (pubkey: string) => {
    failure.value = '';
    const state = sigport.getState();
    const account = state.accounts.find((candidate) => candidate.pubkey === pubkey);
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

  return (
    <section class="sigport-signin" aria-busy={view.value.busy}>
      {props.title && <h2>{props.title}</h2>}

      {detecting.value && <p class="sigport-note">Looking for ways to sign in…</p>}

      {screenView.value ? (
        <div class="sigport-view">
          <h3>{screenView.value.title}</h3>
          {screenView.value.lede && <p class="sigport-note">{screenView.value.lede}</p>}

          {screenView.value.fields.map((field) => (
            <label key={field.name} class="sigport-view-field">
              <span>{field.label}</span>
              <input
                name={field.name}
                type={field.type}
                value={field.value}
                placeholder={field.placeholder ?? undefined}
                autocomplete="off"
              />
            </label>
          ))}

          {screenView.value.actions.map((action) => (
            <button
              key={action.id}
              type="button"
              class={action.primary ? 'sigport-open-uri' : 'sigport-back'}
              onClick$={() => runAction(action.id)}
            >
              {action.label}
            </button>
          ))}

          {screenView.value.note && <p class="sigport-note">{screenView.value.note}</p>}

          <button type="button" class="sigport-back" onClick$={back}>
            Back
          </button>
        </div>
      ) : view.value.screen === 'catalog' ? (
        <div class="sigport-catalog">
          <p class="sigport-note">Signer apps — key stays on your phone</p>
          <ul class="sigport-rows">
            {catalog.value.shown.map((app) => (
              <li key={app.id} class="sigport-row">
                <button
                  type="button"
                  class="sigport-catalog-link"
                  onClick$={() => openInApp(app.id, app.name)}
                >
                  <span class="sigport-row-label">Sign in with {app.name}</span>
                  <small class="sigport-row-note">{app.platforms}</small>
                  <span class="sigport-chevron" aria-hidden="true">
                    ›
                  </span>
                </button>
                {app.installed && <small class="sigport-installed">installed</small>}
                {app.link === 'download' && (
                  <a class="sigport-get" href={app.href} target="_blank" rel="noreferrer">
                    Not installed?
                  </a>
                )}
              </li>
            ))}
          </ul>
          <button type="button" class="sigport-back" onClick$={back}>
            Back
          </button>
        </div>
      ) : view.value.screen === 'unlock' ? (
        <div class="sigport-unlock">
          <p class="sigport-note">
            This account needs unlocking before it can sign
          </p>
          <button
            type="button"
            class="sigport-back"
            onClick$={() => unlock(view.value.screenAccount ?? '')}
          >
            Unlock
          </button>
          <button type="button" class="sigport-back" onClick$={back}>
            Back
          </button>
        </div>
      ) : (
        <>
          <ul class="sigport-rows">
            {rows.value.shown.map((row) => (
              <SigportRow key={row.id} row={row} busy={view.value.busy} onChoose$={choose} />
            ))}
          </ul>

          {rows.value.others.length > 0 && (
            <details class="sigport-others">
              <summary>Other ways ({rows.value.others.length})</summary>
              <ul class="sigport-rows">
                {rows.value.others.map((row) => (
                  <SigportRow key={row.id} row={row} busy={view.value.busy} onChoose$={choose} />
                ))}
              </ul>
            </details>
          )}

          <button type="button" class="sigport-catalog-open" onClick$={() => sigport.openCatalog('remote')}>
            Primal, Clave, Amber…
          </button>
        </>
      )}

      {pairing.value && (
        <div class="sigport-pairing">
          {pairing.value.uri ? (
            <>
              <button
                type="button"
                class="sigport-open-uri"
                onClick$={() => (window.location.href = pairing.value!.uri!)}
              >
                Open {forApp.value || 'signer app'}
              </button>
              <p class="sigport-note">or copy the code into the app</p>
              <a class="sigport-uri" href={pairing.value.uri}>
                <code>{pairing.value.uri}</code>
              </a>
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
            </>
          )}
          <button type="button" class="sigport-back" onClick$={back}>
            Back
          </button>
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

      {view.value.activePubkey && (
        <button
          type="button"
          class="sigport-signout"
          onClick$={() => sigport.signOut()}
        >
          Sign out
        </button>
      )}
    </section>
  );
});
