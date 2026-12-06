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
export const SigportButton = component$<SigportButtonProps>((props) => (
  <button
    type="button"
    class={{
      'sigport-btn': true,
      'sigport-btn--primary': props.primary === true,
      'sigport-btn--dashed': props.dashed === true,
    }}
    disabled={props.disabled}
    onClick$={props.onClick$}
  >
    {props.icon && (
      <svg class="sigport-btn-icon" viewBox="0 0 24 24" aria-hidden="true">
        {props.icon.map((path, index) => (
          <path key={index} d={path} fill="currentColor" />
        ))}
      </svg>
    )}
    <span class="sigport-btn-text">
      <span class="sigport-btn-label">{props.label}</span>
      {props.note && <small class="sigport-btn-note">{props.note}</small>}
    </span>
  </button>
));
