import { component$, type PropFunction } from '@builder.io/qwik';
import { SigportButton } from './sigport-button';
import { SigportQr } from './sigport-qr';

export interface SigportPairingProps {
  /** The `nostrconnect://` code; `''` while the relays are still checked. */
  uri: string;
  onBack$: PropFunction<() => void>;
  onRetry$: PropFunction<() => void>;
  onCatalog$: PropFunction<() => void>;
}

/** A faint text link. */
const LINK =
  'mt-3 inline-block cursor-pointer border-0 bg-transparent p-0 text-xs text-neutral-500 underline underline-offset-2 hover:text-black dark:text-neutral-400 dark:hover:text-white';
const NOTE = 'mt-3 text-xs text-neutral-500 dark:text-neutral-400';

/**
 * A pairing in progress — one plain string, nothing dereferenceable.
 *
 * The store's `pairing` is null while relays are checked and null again once
 * the phone approves, and Qwik re-evaluates JSX in a LATER pass than the render
 * that built it (`i(l => l.pairing.uri, [e])` in the compiled bundle). Each
 * nullable read here has already killed a page: `can't access property "uri",
 * t.value is null`, then `l.pairing is null`, then — with the string in place —
 * `No input text`, because the QR was rebuilt from `''`.
 *
 * So: the code is a `string` that is `''` when there is none, an empty code
 * draws the waiting branch, and `SigportQr` draws nothing for `''`.
 */
export const SigportPairingPanel = component$<SigportPairingProps>((props) => {
  const uri = props.uri;

  return (
    <div class="mt-1">
      {uri ? (
        <>
          {/* `pointer-coarse:` is the media query: a phone cannot scan its
              own screen, so it gets the deep link only. No signal, no
              `useVisibleTask$`, no matchMedia listener to get wrong. */}
          <SigportQr
            value={uri}
            class="pointer-coarse:hidden mx-auto mb-4 block rounded-lg border border-neutral-200 bg-white p-2 dark:border-neutral-800"
          />
          <p class={NOTE + ' pointer-coarse:hidden'}>
            Scan with Primal, Clave, Amber or Nsec.app
          </p>

          {/* A real anchor, not `location.href =`: iOS only opens an
              installed app from a direct tap on a custom-scheme link. */}
          <a
            class="mt-2 flex min-h-10 w-full items-center justify-center gap-2.5 rounded-lg border border-transparent bg-black px-3 py-1.5 text-center text-sm font-medium text-white no-underline transition hover:opacity-85 active:scale-[0.995] dark:bg-white dark:text-black"
            href={uri}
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
            href={uri}
          >
            <code>{uri}</code>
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
