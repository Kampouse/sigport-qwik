import { $, component$, type PropFunction } from '@builder.io/qwik';
import { DEFAULT_SCOPE, session } from '../session';
import { useSigport } from '../use-sigport';
import { SigportRow } from './sigport-row';
import { SigportScreens } from './sigport-screens';
import { cx } from '../cx';

/** The full list's copy. */
export const SIGNIN_LABELS = {
  loading: 'Looking for ways to sign in…',
  otherWays: 'Other ways',
  catalog: 'Primal, Clave, Amber…',
} as const;

export interface SigportSignInProps {
  /** Which session this list signs into; `default` when omitted. */
  scope?: string;
  /** Heading above the list. */
  title?: string;
  /** The signed-in account's public key (hex) — plain JSON, never the account. */
  onAccount$?: PropFunction<(pubkey: string) => void>;
  /** Copy overrides, keyed as `SIGNIN_LABELS`. */
  labels?: Partial<Record<keyof typeof SIGNIN_LABELS, string>>;
  /** Merged into the list. */
  class?: string;
}

/** A faint text link, and the details summary that hides its marker. */
const LINK =
  'mt-3 inline-block cursor-pointer border-0 bg-transparent p-0 text-xs text-link underline-offset-2 hover:underline';
const SUMMARY =
  'cursor-pointer list-none text-xs text-muted-foreground hover:text-foreground [&::-webkit-details-marker]:hidden';

/**
 * The full list of ways to sign in, every row the store planned.
 *
 * Switched from a PROP for the same reason as the card: a conditional over a
 * signal freezes and Back leaves the screens up.
 */
const SigportListBody = component$<SigportSignInProps & { visible: boolean }>(
  (props) => {
    const scope = props.scope ?? DEFAULT_SCOPE;
    const { view, rows } = useSigport(scope);

    const choose = $(async (id: string) => {
      await session(scope).choose(id);
      const pubkey = session(scope).manager.active?.pubkey ?? '';
      if (pubkey && props.onAccount$) await props.onAccount$(pubkey);
    });

    if (!props.visible)
      return (
        <SigportScreens
          onAccount$={props.onAccount$}
          scope={props.scope ?? DEFAULT_SCOPE}
        />
      );

    return (
      <>
        {view.value.status !== 'ready' && (
          <p class="mt-3 text-xs text-muted-foreground">
            {props.labels?.loading ?? SIGNIN_LABELS.loading}
          </p>
        )}

        <ul class={cx('m-0 grid list-none gap-2 p-0', props.class)}>
          {rows.value.shown.map((row) => (
            <SigportRow
              key={row.id}
              row={row}
              busy={view.value.busy}
              onChoose$={choose}
            />
          ))}
        </ul>

        {rows.value.others.length > 0 && (
          <details class="mt-3">
            <summary class={SUMMARY}>
              {props.labels?.otherWays ?? SIGNIN_LABELS.otherWays} (
              {rows.value.others.length})
            </summary>
            <ul class="mt-2 grid list-none gap-2 p-0">
              {rows.value.others.map((row) => (
                <SigportRow
                  key={row.id}
                  row={row}
                  busy={view.value.busy}
                  onChoose$={choose}
                />
              ))}
            </ul>
          </details>
        )}

        <button
          type="button"
          class={LINK}
          onClick$={() => session(scope).openCatalog('remote')}
        >
          {props.labels?.catalog ?? SIGNIN_LABELS.catalog}
        </button>

        {view.value.activePubkey && (
          <button
            type="button"
            class="mt-3 block cursor-pointer rounded-md border border-border px-2.5 py-1.5 text-xs text-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
            onClick$={() => session(scope).signOut()}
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
      class="rounded-xl border border-border bg-card p-5 text-card-foreground"
      aria-busy={view.value.busy}
    >
      {props.title && (
        <h2 class="mb-3 text-sm font-medium text-card-foreground">
          {props.title}
        </h2>
      )}
      <SigportListBody
        visible={view.value.screen === 'list'}
        onAccount$={props.onAccount$}
      />
    </section>
  );
});
