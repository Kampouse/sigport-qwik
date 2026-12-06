import { component$, type PropFunction } from '@builder.io/qwik';
import type { Row } from '@sigport/core';
import { cx } from '../cx';

/**
 * The fields a row is DRAWN from — all but `id`/`label` optional, so a host can
 * build a row by hand without constructing `@sigport/core`'s whole `Row`.
 */
export interface SigportRowData {
  id: string;
  label: string;
  note?: string;
  icon?: readonly string[];
  logo?: string;
  /** `false` greys the row out; anything else leaves it clickable. */
  enabled?: boolean;
  dashed?: boolean;
  opens?: boolean;
}

export interface SigportRowProps {
  row: Row | SigportRowData;
  busy: boolean;
  /** Called with the row's id; the panel decides what that means. */
  onChoose$: PropFunction<(id: string) => void>;
  /** Merged into the row's `<li>`. */
  class?: string;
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
    <li class={cx(props.class)}>
      <button
        type="button"
        disabled={row.enabled === false || props.busy}
        onClick$={() => props.onChoose$(row.id)}
        class={cx([
          'flex min-h-10 w-full items-center gap-2.5 rounded-md border border-border bg-background px-3 py-1.5 text-left text-sm text-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50',
          row.dashed && 'border-dashed',
        ])}
      >
        {row.logo && <img src={row.logo} alt="" width={22} height={22} />}
        <span class="text-sm font-medium">{row.label}</span>
        {row.note && (
          <small class="text-xs text-muted-foreground">{row.note}</small>
        )}
        {row.opens && (
          <span class="ml-auto text-muted-foreground" aria-hidden="true">
            ›
          </span>
        )}
      </button>
    </li>
  );
});
