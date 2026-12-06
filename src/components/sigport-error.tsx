import { component$, type PropFunction } from '@builder.io/qwik';

export interface SigportErrorProps {
  message: string;
  onDismiss$: PropFunction<() => void>;
}

/** A failure from the store or from a click: better-hub's alert, one Dismiss. */
export const SigportError = component$<SigportErrorProps>((props) => (
  <p
    class="mt-3 flex items-start justify-between gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-xs leading-snug text-destructive"
    role="alert"
  >
    {props.message}
    <button
      type="button"
      class="shrink-0 cursor-pointer border-0 bg-transparent text-xs text-inherit underline underline-offset-2"
      onClick$={props.onDismiss$}
    >
      Dismiss
    </button>
  </p>
));
