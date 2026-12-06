import { $, component$, useComputed$, useSignal, type PropFunction } from '@builder.io/qwik';
import { sigport } from '~/lib/sigport';
import { ICONS, type Row } from '@sigport/core';
import { useSigport } from '~/lib/use-sigport';
import { SigportButton } from './sigport-button';
import { SigportScreens } from './sigport-screens';

export interface SigportProvidersProps {
  /** Heading above the buttons. */
  title?: string;
  /** Row ids to offer, in this order. The rest stay on `/all`. */
  ids?: readonly string[];
  /** The signed-in account's public key (hex) — plain JSON. */
  onAccount$?: PropFunction<(pubkey: string) => void>;
}

const DEFAULT_IDS: readonly string[] = ['extension', 'passkey', 'local', 'guest'];

/** Google-style wording per row id. */
const LABELS: Readonly<Record<string, string>> = {
  extension: 'Continue with a browser extension',
  passkey: 'Continue with a passkey',
  local: 'Create a new identity',
  guest: 'Continue as a guest',
  readonly: 'Continue read-only',
  remote: 'Continue with a signer app',
};

/**
 * The Google-OAuth-shaped kit: a short stack of branded buttons, each one a
 * real `choose()` call, plus whatever screen an adapter needs next.
 *
 * Use it for the main sign-in card and keep `SigportSignIn` (the full list)
 * for an "all the ways to sign in" page — the two share `SigportScreens`, so
 * passkey, local identities and pairing behave the same in both.
 */
export const SigportProviders = component$<SigportProvidersProps>((props) => {
  const { view, rows, screenView } = useSigport();
  const failure = useSignal('');

  const offered = useComputed$(() => {
    const all = [...rows.value.shown, ...rows.value.others];
    return (props.ids ?? DEFAULT_IDS)
      .map((id) => all.find((row) => row.id === id))
      .filter((row): row is Row => row !== undefined);
  });

  const busyScreen = useComputed$(
    () => screenView.value !== null || view.value.screen !== 'list' || view.value.pairing !== null,
  );

  const choose = $(async (id: string) => {
    failure.value = '';
    try {
      await sigport.choose(id);
      const pubkey = sigport.manager.active?.pubkey ?? '';
      if (pubkey && props.onAccount$) await props.onAccount$(pubkey);
    } catch (error) {
      failure.value = `sign-in failed: ${(error as Error)?.message ?? String(error)}`;
    }
  });

  return (
    <section class="sigport-providers" aria-busy={view.value.busy}>
      {props.title && <h2>{props.title}</h2>}

      {busyScreen.value ? (
        <SigportScreens onAccount$={props.onAccount$} />
      ) : (
        <>
          {offered.value.map((row) => (
            <SigportButton
              key={row.id}
              icon={row.icon}
              label={LABELS[row.id] ?? `Continue with ${row.label}`}
              note={row.note}
              disabled={!row.enabled || view.value.busy}
              dashed={row.dashed}
              onClick$={() => choose(row.id)}
            />
          ))}

          <SigportButton
            icon={ICONS.phone}
            label="Continue with a signer app"
            note="Primal, Clave, Amber — scan a code"
            onClick$={() => sigport.openCatalog('remote')}
          />
        </>
      )}

      {failure.value && (
        <p class="sigport-error" role="alert">
          {failure.value}
          <button type="button" onClick$={() => (failure.value = '')}>
            Dismiss
          </button>
        </p>
      )}
    </section>
  );
});
