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
    <li
      class={{
        'sigport-row': true,
        'sigport-row--top': row.emphasis === 'top',
        'sigport-row--likely': row.emphasis === 'likely',
        'sigport-row--dashed': row.dashed,
      }}
    >
      <button
        type="button"
        disabled={!row.enabled || props.busy}
        onClick$={() => props.onChoose$(row.id)}
      >
        {row.logo && <img src={row.logo} alt="" width={22} height={22} />}
        <span class="sigport-row-label">{row.label}</span>
        {row.note && <small class="sigport-row-note">{row.note}</small>}
        {row.opens && (
          <span class="sigport-chevron" aria-hidden="true">
            ›
          </span>
        )}
      </button>
    </li>
  );
});
