import { component$, type PropFunction } from '@builder.io/qwik';
import type { SigportPairing } from '~/lib/use-sigport';
import { SigportButton } from './sigport-button';
import { SigportQr } from './sigport-qr';

export interface SigportPairingProps {
  /** A pairing that EXISTS — never `null`. The parent guards on a prop. */
  pairing: SigportPairing;
  onBack$: PropFunction<() => void>;
  onRetry$: PropFunction<() => void>;
  onCatalog$: PropFunction<() => void>;
}

/** A faint text link. */
const LINK =
  'mt-3 inline-block cursor-pointer border-0 bg-transparent p-0 text-xs text-neutral-500 underline underline-offset-2 hover:text-black dark:text-neutral-400 dark:hover:text-white';
const NOTE = 'mt-3 text-xs text-neutral-500 dark:text-neutral-400';

/**
 * A pairing in progress. Takes the pairing as a PROP.
 *
 * Reading `pairing.value` twice in one JSX tree is a crash, not a staleness
 * bug: Qwik compiles JSX children into lazy thunks, so `{pairing.value && …
 * pairing.value.uri}` evaluates the guard in one render pass and the body in a
 * later one. When the phone actually approves, the pairing goes null between
 * the two reads and the page dies with
 * `QWIK ERROR can't access property "uri", t.value is null`.
 */
export const SigportPairingPanel = component$<SigportPairingProps>((props) => {
  const pair = props.pairing;

  return (
    <div class="mt-1">
      {pair.uri ? (
        <>
          {/* `pointer-coarse:` is the media query itself — a phone cannot
              scan its own screen, so it gets the deep link only. No signal,
              no `useVisibleTask$`, no matchMedia listener to get wrong. */}
          <SigportQr
            value={pair.uri}
            class="pointer-coarse:hidden mx-auto mb-4 block rounded-lg border border-neutral-200 bg-white p-2 dark:border-neutral-800"
          />
          <p class={NOTE + ' pointer-coarse:hidden'}>
            Scan with Primal, Clave, Amber or Nsec.app
          </p>

          {/* A real anchor, not `location.href =`: iOS only opens an
              installed app from a direct tap on a custom-scheme link. */}
          <a
            class="mt-2 flex min-h-10 w-full items-center justify-center gap-2.5 rounded-lg border border-transparent bg-black px-3 py-1.5 text-center text-sm font-medium text-white no-underline transition hover:opacity-85 active:scale-[0.995] dark:bg-white dark:text-black"
            href={pair.uri}
          >
            Open the signer app
          </a>

          <p class={NOTE + ' pointer-fine:hidden'}>
            Approve there — the key never leaves the app
          </p>
          <p class={NOTE + ' pointer-coarse:hidden'}>
            or copy the code into the app
          </p>
          <a
            class="mt-2.5 block break-all rounded-lg border border-neutral-200 px-3 py-2.5 font-mono text-[11px] leading-snug text-neutral-500 no-underline hover:border-neutral-400 dark:border-neutral-800 dark:text-neutral-400"
            href={pair.uri}
          >
            <code>{pair.uri}</code>
          </a>

          <button type="button" class={LINK} onClick$={props.onCatalog$}>
            Which apps can scan this?
          </button>
        </>
      ) : (
        <>
          <p class={NOTE}>Connecting to a relay…</p>
          <SigportButton label="Try again" onClick$={props.onRetry$} />
        </>
      )}
      <SigportButton label="Back" onClick$={props.onBack$} />
    </div>
  );
});
