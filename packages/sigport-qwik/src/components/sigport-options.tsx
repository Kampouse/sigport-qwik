import {
  $,
  component$,
  useComputed$,
  useSignal,
  type PropFunction,
} from '@builder.io/qwik';
import { ICONS, type Row } from '@sigport/core';
import { DEFAULT_SCOPE, session } from '../session';
import { useSigport } from '../use-sigport';
import { PAIRING_RELAYS } from '../relays';
import { SigportButton } from './sigport-button';
import { SigportError } from './sigport-error';

export interface SigportOptionsProps {
  /** Which session these rows sign into; `default` when omitted. */
  scope?: string;
  /** Row ids to offer, in this order. */
  ids?: readonly string[];
  onAccount$?: PropFunction<(pubkey: string) => void>;
  /** Relays a pairing goes through; `PAIRING_RELAYS` by default. */
  relays?: readonly string[];
  /**
   * Copy, keyed by row id (`extension`, `passkey`, `local`, `guest`,
   * `readonly`, `scan`, `scanNote`) — a host translates or rewords here.
   */
  labels?: Partial<Record<string, string>>;
}

const DEFAULT_IDS: readonly string[] = [
  'extension',
  'passkey',
  'local',
  'guest',
];

/** Google-style wording per row id. */
export const OPTION_LABELS: Readonly<Record<string, string>> = {
  extension: 'Continue with a browser extension',
  passkey: 'Continue with a passkey',
  local: 'Create a new identity',
  guest: 'Continue as a guest',
  readonly: 'Continue read-only',
  scan: 'Scan a QR code to log in',
  scanNote: 'Primal, Clave, Amber, Nsec.app',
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
  const scope = props.scope ?? DEFAULT_SCOPE;
  const { view, rows } = useSigport(scope);
  const failure = useSignal('');

  const offered = useComputed$(() => {
    const all = [...rows.value.shown, ...rows.value.others];
    return (props.ids ?? DEFAULT_IDS)
      .map((id) => all.find((row) => row.id === id))
      .filter((row): row is Row => row !== undefined);
  });

  const choose = $(async (id: string) => {
    failure.value = '';
    try {
      await session(scope).choose(id);
      // `setPairingRelays` needs the view screen open, and only then does it
      // store the relays and make a code — it is a no-op on the list screen.
      if (id === 'remote')
        await session(scope).setPairingRelays(props.relays ?? PAIRING_RELAYS);
      const pubkey = session(scope).manager.active?.pubkey ?? '';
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
          label={
            props.labels?.[row.id] ??
            OPTION_LABELS[row.id] ??
            `Continue with ${row.label}`
          }
          note={row.note}
          disabled={!row.enabled || view.value.busy}
          dashed={row.dashed}
          onClick$={() => choose(row.id)}
        />
      ))}

      <SigportButton
        icon={ICONS.phone}
        label={props.labels?.scan ?? OPTION_LABELS.scan}
        note={props.labels?.scanNote ?? OPTION_LABELS.scanNote}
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
