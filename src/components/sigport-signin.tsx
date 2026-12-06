import { $, component$, useSignal, type PropFunction } from '@builder.io/qwik';
import { sigport } from '~/lib/sigport';
import { useSigport } from '~/lib/use-sigport';
import { SigportRow } from './sigport-row';
import { SigportScreens } from './sigport-screens';

export interface SigportSignInProps {
  /** Heading above the list. */
  title?: string;
  /** The signed-in account's public key (hex) — plain JSON, never the account object. */
  onAccount$?: PropFunction<(pubkey: string) => void>;
}

/**
 * The full list of ways to sign in, every row the store planned.
 *
 * Screens that are not the list (an adapter's view, the catalog, a pairing, an
 * unlock) live in `SigportScreens`, which the Google-style `SigportProviders`
 * kit uses too — one implementation, two front doors.
 */
export const SigportSignIn = component$<SigportSignInProps>((props) => {
  const { view, rows } = useSigport();
  const failure = useSignal('');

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
    <section class="sigport-signin" aria-busy={view.value.busy}>
      {props.title && <h2>{props.title}</h2>}

      {view.value.status !== 'ready' && view.value.screen === 'list' && (
        <p class="sigport-note">Looking for ways to sign in…</p>
      )}

      {view.value.screen === 'list' && (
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

          <button
            type="button"
            class="sigport-catalog-open"
            onClick$={() => sigport.openCatalog('remote')}
          >
            Primal, Clave, Amber…
          </button>
        </>
      )}

      <SigportScreens onAccount$={props.onAccount$} />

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
