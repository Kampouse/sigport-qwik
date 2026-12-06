import { component$, useComputed$, type PropFunction } from '@builder.io/qwik';
import { useSigport } from '~/lib/use-sigport';
import { SigportOptions } from './sigport-options';
import { SigportScreens } from './sigport-screens';

export interface SigportProvidersProps {
  /** Heading above the card. */
  title?: string;
  /** Row ids to offer, in this order. */
  ids?: readonly string[];
  /** The signed-in account's public key (hex) — plain JSON. */
  onAccount$?: PropFunction<(pubkey: string) => void>;
}

/**
 * Switches the card on a PROP, not on a signal read inside its own JSX.
 *
 * `{busy ? <Screens/> : <Options/>}` in one component compiles to a Qwik toggle
 * that only re-evaluates nullishness: the store goes back to `list`, the panel
 * stays on screen and Back looks dead. A component re-renders whole when a prop
 * changes, and `busy` is a plain boolean.
 */
const SigportCardBody = component$<SigportProvidersProps & { busy: boolean }>(
  (props) => {
    if (props.busy) return <SigportScreens onAccount$={props.onAccount$} />;
    return <SigportOptions ids={props.ids} onAccount$={props.onAccount$} />;
  },
);

/**
 * The Google-OAuth-shaped kit: four provider rows and one purpose-built
 * `Scan a QR code to log in` that goes straight to the pairing code.
 *
 * The card is better-hub's: `bg-card`, a hairline `border-border`, 16px radius.
 */
export const SigportProviders = component$<SigportProvidersProps>((props) => {
  const { view, screenView } = useSigport();

  const busy = useComputed$(
    () =>
      screenView.value !== null ||
      view.value.screen !== 'list' ||
      view.value.pairing !== null,
  );

  return (
    <section
      class="rounded-xl border border-border bg-card p-5 text-card-foreground"
      aria-busy={view.value.busy}
      data-screen={view.value.screen}
      data-busy={String(busy.value)}
    >
      {props.title && (
        <h2 class="mb-3 text-sm font-medium text-card-foreground">
          {props.title}
        </h2>
      )}
      <SigportCardBody
        busy={busy.value}
        ids={props.ids}
        onAccount$={props.onAccount$}
      />
    </section>
  );
});
