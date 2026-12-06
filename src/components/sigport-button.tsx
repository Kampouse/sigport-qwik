import { component$, type PropFunction } from '@builder.io/qwik';

export interface SigportButtonProps {
  /** SVG path data straight from the store's own icon set. */
  icon?: readonly string[];
  label: string;
  note?: string;
  disabled?: boolean;
  dashed?: boolean;
  primary?: boolean;
  onClick$: PropFunction<() => void>;
}

/**
 * One Google-style sign-in button: brand icon, a sentence, small print.
 *
 * The click stays a QRL (`PropFunction`) so a passkey or a signer prompt still
 * runs inside a real user gesture — an `onClick$` bound in the parent is a QRL
 * the child calls, never a plain function.
 */
export const SigportButton = component$<SigportButtonProps>((props) => {
  const primary = props.primary === true;

  return (
    <button
      type="button"
      class={[
        // Shape only — never a colour and never an alignment. Two competing
        // Tailwind utilities of the same property resolve by STYLESHEET order,
        // not class order: `bg-white bg-black` painted white, and the primary
        // row stayed left-aligned because `justify-start` won. Each variant
        // owns its own colours and alignment, so nothing competes.
        'mt-2 flex min-h-10 w-full items-center gap-2.5 rounded-lg border px-3 py-1.5 text-sm transition focus-visible:outline-2 focus-visible:outline-offset-1 active:scale-[0.995] disabled:cursor-not-allowed disabled:opacity-50',
        primary
          ? 'justify-center border-transparent bg-black text-center font-medium text-white hover:opacity-85 focus-visible:outline-black dark:bg-white dark:text-black dark:focus-visible:outline-white'
          : 'justify-start border-neutral-200 bg-white text-left text-black hover:bg-neutral-50 focus-visible:outline-black dark:border-neutral-800 dark:bg-black dark:text-white dark:hover:bg-neutral-900 dark:focus-visible:outline-white',
        props.dashed === true && 'border-dashed',
      ]}
      disabled={props.disabled}
      onClick$={props.onClick$}
    >
      {props.icon && (
        <svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          {props.icon.map((path, index) => (
            <path key={index} d={path} fill="currentColor" />
          ))}
        </svg>
      )}
      <span class="flex min-w-0 flex-col">
        <span class="text-sm font-medium leading-tight">{props.label}</span>
        {props.note && (
          <small
            class={
              primary
                ? 'text-xs leading-tight opacity-70'
                : 'text-xs leading-tight text-neutral-500 dark:text-neutral-400'
            }
          >
            {props.note}
          </small>
        )}
      </span>
    </button>
  );
});
