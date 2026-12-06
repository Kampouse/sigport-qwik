import { component$, useComputed$, type PropFunction } from '@builder.io/qwik';
import { useSigport } from '../use-sigport';
import { DEFAULT_SCOPE } from '../session';
import { SigportOptions } from './sigport-options';
import { SigportScreens } from './sigport-screens';
import { cx } from '../cx';
import { Show } from './show';

export interface SigportProvidersProps {
  /** Heading above the card. */
  title?: string;
  /** Row ids to offer, in this order. */
  ids?: readonly string[];
  /** The signed-in account's public key (hex) — plain JSON. */
  onAccount$?: PropFunction<(pubkey: string) => void>;
  /** Relays a pairing goes through; `PAIRING_RELAYS` by default. */
  relays?: readonly string[];
  /**
   * Copy for the rows and screens, keyed by row id or by the label maps
   * (`OPTION_LABELS`, `PAIRING_LABELS`, `SCREEN_LABELS`) — one bag, merged
   * over the defaults.
   */
  labels?: Partial<Record<string, string>>;
  /** Merged into the card's `<section>`, after its defaults. */
  class?: string;
  /** Which session this card signs into; `default` when omitted. */
  scope?: string;
}

/**
 * The Google-OAuth-shaped kit: four provider rows and one purpose-built
 * `Scan a QR code to log in` that goes straight to the pairing code.
 *
 * `Show` switches it: `when$` runs inside a task's `track(...)`, so the card
 * leaves a screen when the store does — a ternary in one component compiled to
 * a Qwik toggle that only re-evaluated nullishness, and the panel stayed put.
 *
 * The card is better-hub's: `bg-card`, a hairline `border-border`, 16px radius.
 */
export const SigportProviders = component$<SigportProvidersProps>((props) => {
  const scope = props.scope ?? DEFAULT_SCOPE;
  const { view, screenView } = useSigport(scope);

  const busy = useComputed$(
    () =>
      screenView.value !== null ||
      view.value.screen !== 'list' ||
      view.value.pairing !== null,
  );

  return (
    <section
      class={cx(
        'rounded-xl border border-border bg-card p-5 text-card-foreground',
        props.class,
      )}
      aria-busy={view.value.busy}
      data-screen={view.value.screen}
      data-busy={String(busy.value)}
    >
      {props.title && (
        <h2 class="mb-3 text-sm font-medium text-card-foreground">
          {props.title}
        </h2>
      )}
      <Show
        when$={() => busy.value}
        then$={() => (
          <SigportScreens
            onAccount$={props.onAccount$}
            relays={props.relays}
            labels={props.labels}
            scope={scope}
          />
        )}
        else$={() => (
          <SigportOptions
            ids={props.ids}
            onAccount$={props.onAccount$}
            relays={props.relays}
            labels={props.labels}
            scope={scope}
          />
        )}
      />
    </section>
  );
});
