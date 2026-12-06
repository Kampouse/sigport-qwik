import { component$, type PropFunction } from '@builder.io/qwik';
import type { Row } from '@sigport/core';

export interface SigportRowProps {
  row: Row;
  busy: boolean;
  /** Called with the row's id; the panel decides what that means. */
  onChoose$: PropFunction<(id: string) => void>;
}

/**
 * One line of the sign-in list, drawn from `describeRows`.
 *
 * The click stays a real user gesture (`onClick$`) — passkey and bunker prompts
 * need one — and `row` is plain JSON, so it survives the resume boundary.
 */
export const SigportRow = component$<SigportRowProps>((props) => {
  const { row } = props;

  return (
    <li>
      <button
        type="button"
        disabled={!row.enabled || props.busy}
        onClick$={() => props.onChoose$(row.id)}
        class={[
          'flex min-h-10 w-full items-center gap-2.5 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-left text-sm text-black transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50',
          'dark:border-neutral-800 dark:bg-black dark:text-white dark:hover:bg-neutral-900',
          row.dashed && 'border-dashed',
        ]}
      >
        {row.logo && <img src={row.logo} alt="" width={22} height={22} />}
        <span class="text-sm font-medium">{row.label}</span>
        {row.note && (
          <small class="text-xs text-neutral-500 dark:text-neutral-400">
            {row.note}
          </small>
        )}
        {row.opens && (
          <span
            class="ml-auto text-neutral-400 dark:text-neutral-500"
            aria-hidden="true"
          >
            ›
          </span>
        )}
      </button>
    </li>
  );
});
