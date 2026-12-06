import { $, component$, useSignal, type PropFunction } from '@builder.io/qwik';
import { DEFAULT_SCOPE, session } from '../session';
import { useSigport } from '../use-sigport';
import { SigportButton } from './sigport-button';
import { SigportError } from './sigport-error';
import { SigportPairingPanel } from './sigport-pairing';
import { SigportViewScreen } from './sigport-view-screen';
import { PAIRING_RELAYS } from '../relays';
import { cx } from '../cx';

/** The screens' copy; `back` is every Back button on the card. */
export const SCREEN_LABELS = {
  catalog: 'Signer apps — the key stays on your phone',
  unlock: 'This account needs unlocking before it can sign',
  back: 'Back',
} as const;

export interface SigportScreensProps {
  /** Which session these screens drive; `default` when omitted. */
  scope?: string;
  /** Called with the public key after a screen signs someone in. */
  onAccount$?: PropFunction<(pubkey: string) => void>;
  /** Relays a retry goes through; `PAIRING_RELAYS` by default. */
  relays?: readonly string[];
  /** Copy overrides, keyed as `SCREEN_LABELS`. */
  labels?: Partial<Record<string, string>>;
  /** Merged into the wrapper (`contents`, so it changes nothing by default). */
  class?: string;
}

const NOTE = 'mt-3 text-xs text-muted-foreground';
const LINK =
  'mt-3 inline-block cursor-pointer border-0 bg-transparent p-0 text-xs text-link underline-offset-2 hover:underline';

/**
 * Every screen of the store except the list: an adapter's own view, the signer
 * app catalog, the unlock prompt, and a pairing in progress.
 *
 * This is the part that makes passkey and "create a local identity" work —
 * `choose('passkey')` does not sign in, it opens a view with fields and buttons
 * that have to be drawn and run through `session(scope).run`.
 */
export const SigportScreens = component$<SigportScreensProps>((props) => {
  const scope = props.scope ?? DEFAULT_SCOPE;
  const { view, catalog, pairingUri, hasPairing, screen, hasScreen } =
    useSigport(scope);
  const failure = useSignal('');
  const t = (key: string) =>
    props.labels?.[key] ?? SCREEN_LABELS[key as keyof typeof SCREEN_LABELS];

  const back = $(() => {
    failure.value = '';
    session(scope).back();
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
      await session(scope).run(actionId, values);
      const pubkey = session(scope).manager.active?.pubkey ?? '';
      if (pubkey && props.onAccount$) await props.onAccount$(pubkey);
    } catch (error) {
      failure.value = `${actionId} failed: ${(error as Error)?.message ?? String(error)}`;
    }
  });

  /** Unlock a remembered passkey or password account. */
  const unlock = $(async (pubkey: string) => {
    failure.value = '';
    const account = session(scope)
      .getState()
      .accounts.find((candidate) => candidate.pubkey === pubkey);
    if (!account) {
      failure.value = `no remembered account for ${pubkey.slice(0, 12)}…`;
      return;
    }
    try {
      await session(scope).resume(account);
    } catch (error) {
      failure.value = `unlock failed: ${(error as Error)?.message ?? String(error)}`;
    }
  });

  /** Catalog rows start a NIP-46 pairing; download rows go to the app's page. */
  const startPairing = $(async () => {
    failure.value = '';
    try {
      await session(scope).choose('remote');
    } catch (error) {
      failure.value = `pairing failed: ${(error as Error)?.message ?? String(error)}`;
    }
  });

  /** Another code through the relays that answer; no relay picker in the UI. */
  const retryPair = $(async () => {
    failure.value = '';
    try {
      await session(scope).setPairingRelays(props.relays ?? PAIRING_RELAYS);
    } catch (error) {
      failure.value = `pairing failed: ${(error as Error)?.message ?? String(error)}`;
    }
  });

  const openCatalog = $(() => session(scope).openCatalog('remote'));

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
    <div class={cx('contents', props.class)}>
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
          <p class={NOTE}>{t('catalog')}</p>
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
                <small class="ml-1.5 text-[11px] text-muted-foreground">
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
          <SigportButton label={t('back')} onClick$={back} />
        </div>
      )}

      {state.screen === 'unlock' && (
        <div key="unlock" class="mt-1">
          <p class={NOTE}>{t('unlock')}</p>
          <SigportButton
            label="Unlock"
            primary
            onClick$={() => unlock(state.screenAccount ?? '')}
          />
          <SigportButton label={t('back')} onClick$={back} />
        </div>
      )}

      {hasPairing.value && (
        <SigportPairingPanel
          key="pairing"
          uri={pairingUri.value}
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
          onDismiss$={$(() => session(scope).dismissError())}
        />
      )}
    </div>
  );
});
