import { $, component$, type PropFunction } from '@builder.io/qwik';
import { sigport } from '~/lib/sigport';
import { useSigport } from '~/lib/use-sigport';
import { SigportRow } from './sigport-row';
import { SigportScreens } from './sigport-screens';

export interface SigportSignInProps {
  /** Heading above the list. */
  title?: string;
  /** The signed-in account's public key (hex) — plain JSON, never the account. */
  onAccount$?: PropFunction<(pubkey: string) => void>;
}

/** A faint text link, and the details summary that hides its marker. */
const LINK =
  'mt-3 inline-block cursor-pointer border-0 bg-transparent p-0 text-xs text-neutral-500 underline underline-offset-2 hover:text-black dark:text-neutral-400 dark:hover:text-white';

/**
 * The full list of ways to sign in, every row the store planned.
 *
 * Switched from a PROP for the same reason as the card: a conditional over a
 * signal freezes and Back leaves the screens up.
 */
const SigportListBody = component$<SigportSignInProps & { visible: boolean }>(
  (props) => {
    const { view, rows } = useSigport();

    const choose = $(async (id: string) => {
      await sigport.choose(id);
      const pubkey = sigport.manager.active?.pubkey ?? '';
      if (pubkey && props.onAccount$) await props.onAccount$(pubkey);
    });

    if (!props.visible) return <SigportScreens onAccount$={props.onAccount$} />;

    return (
      <>
        {view.value.status !== 'ready' && (
          <p class="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
            Looking for ways to sign in…
          </p>
        )}

        <ul class="m-0 grid list-none gap-2 p-0">
          {rows.value.shown.map((row) => (
            <SigportRow key={row.id} row={row} busy={view.value.busy} onChoose$={choose} />
          ))}
        </ul>

        {rows.value.others.length > 0 && (
          <details class="mt-3">
            <summary class="cursor-pointer list-none text-xs text-neutral-500 hover:text-black [&::-webkit-details-marker]:hidden dark:text-neutral-400 dark:hover:text-white">
              Other ways ({rows.value.others.length})
            </summary>
            <ul class="mt-2 grid list-none gap-2 p-0">
              {rows.value.others.map((row) => (
                <SigportRow key={row.id} row={row} busy={view.value.busy} onChoose$={choose} />
              ))}
            </ul>
          </details>
        )}

        <button
          type="button"
          class={LINK}
          onClick$={() => sigport.openCatalog('remote')}
        >
          Primal, Clave, Amber…
        </button>

        {view.value.activePubkey && (
          <button
            type="button"
            class="mt-3 block cursor-pointer rounded-md border border-neutral-200 bg-transparent px-2.5 py-1.5 text-xs text-black hover:bg-neutral-50 dark:border-neutral-800 dark:text-white dark:hover:bg-neutral-900"
            onClick$={() => sigport.signOut()}
          >
            Sign out
          </button>
        )}
      </>
    );
  },
);

export const SigportSignIn = component$<SigportSignInProps>((props) => {
  const { view } = useSigport();

  return (
    <section
      class="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-black dark:shadow-none"
      aria-busy={view.value.busy}
    >
      {props.title && <h2 class="mb-3 text-sm font-medium">{props.title}</h2>}
      <SigportListBody
        visible={view.value.screen === 'list'}
        onAccount$={props.onAccount$}
      />
    </section>
  );
});
