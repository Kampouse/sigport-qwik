import {
  $,
  component$,
  useComputed$,
  useSignal,
  useVisibleTask$,
  type PropFunction,
} from '@builder.io/qwik';
import { ICONS, type Row } from '@sigport/core';
import { sigport } from '~/lib/sigport';
import { useSigport } from '~/lib/use-sigport';
import { PAIRING_RELAYS } from '~/lib/relays';
import { SigportButton } from './sigport-button';
import { SigportError } from './sigport-error';

export interface SigportOptionsProps {
  /** Row ids to offer, in this order. */
  ids?: readonly string[];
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
};

/**
 * The buttons of the sign-in card.
 *
 * Its own component on purpose: the card switches between this and the store's
 * screens on a PROP, because a `{flag ? <A/> : <B/>}` structure compiles to a
 * Qwik toggle that only re-evaluates nullishness — Back would leave the panel
 * on screen.
 */
export const SigportOptions = component$<SigportOptionsProps>((props) => {
  const { view, rows } = useSigport();
  const failure = useSignal('');
  const touch = useSignal(false);

  useVisibleTask$(
    ({ cleanup }) => {
      const query = window.matchMedia('(pointer: coarse)');
      touch.value = query.matches;
      const onChange = () => {
        touch.value = query.matches;
      };
      query.addEventListener('change', onChange);
      cleanup(() => query.removeEventListener('change', onChange));
    },
    { strategy: 'document-ready' },
  );

  const offered = useComputed$(() => {
    const all = [...rows.value.shown, ...rows.value.others];
    return (props.ids ?? DEFAULT_IDS)
      .map((id) => all.find((row) => row.id === id))
      .filter((row): row is Row => row !== undefined);
  });

  const choose = $(async (id: string) => {
    failure.value = '';
    try {
      await sigport.choose(id);
      // `setPairingRelays` needs the view screen open, and only then does it
      // store the relays and make a code — it is a no-op on the list screen.
      if (id === 'remote') await sigport.setPairingRelays(PAIRING_RELAYS);
      const pubkey = sigport.manager.active?.pubkey ?? '';
      if (pubkey && props.onAccount$) await props.onAccount$(pubkey);
    } catch (error) {
      failure.value = `sign-in failed: ${(error as Error)?.message ?? String(error)}`;
    }
  });

  return (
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
        label={touch.value ? 'Log in with a signer app' : 'Scan a QR code to log in'}
        note={
          touch.value
            ? 'Primal, Clave, Amber — opens in the app'
            : 'Primal, Clave, Amber, Nsec.app'
        }
        onClick$={() => choose('remote')}
      />

      {failure.value && (
        <SigportError
          message={failure.value}
          onDismiss$={$(() => (failure.value = ''))}
        />
      )}
    </>
  );
});
