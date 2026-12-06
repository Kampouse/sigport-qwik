import { component$, type PropFunction } from '@builder.io/qwik';
import { cx } from '../cx';

export interface SigportButtonProps {
  /** SVG path data straight from the store's own icon set. */
  icon?: readonly string[];
  label: string;
  note?: string;
  disabled?: boolean;
  dashed?: boolean;
  primary?: boolean;
  onClick$: PropFunction<() => void>;
  /** Merged after the defaults, so a host can restyle the row. */
  class?: string;
}

/**
 * One sign-in row — better-hub's outline button, or its primary when the row is
 * the one action the screen is asking for.
 *
 * The click stays a QRL (`PropFunction`) so a passkey or a signer prompt still
 * runs inside a real user gesture. The base list is shape only: two competing
 * Tailwind utilities resolve by STYLESHEET order, not class order, so each
 * variant owns its own colours and alignment.
 */
export const SigportButton = component$<SigportButtonProps>((props) => {
  const primary = props.primary === true;

  return (
    <button
      type="button"
      class={cx(
        [
          'mt-2 flex min-h-10 w-full items-center gap-2.5 rounded-md border px-3 py-1.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-[0.995] disabled:pointer-events-none disabled:opacity-50',
          primary
            ? 'justify-center border-transparent bg-primary text-center font-medium text-primary-foreground hover:bg-primary/90'
            : 'justify-start border-border bg-background text-left text-foreground hover:bg-accent hover:text-accent-foreground',
          props.dashed === true && 'border-dashed',
        ],
        props.class,
      )}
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
                : 'text-xs leading-tight text-muted-foreground'
            }
          >
            {props.note}
          </small>
        )}
      </span>
    </button>
  );
});
