import { component$, type PropFunction } from '@builder.io/qwik';
import { cx } from '../cx';

export const ERROR_LABELS = { dismiss: 'Dismiss' } as const;

export interface SigportErrorProps {
  message: string;
  onDismiss$: PropFunction<() => void>;
  /** Copy overrides, keyed as `ERROR_LABELS`. */
  labels?: Partial<Record<keyof typeof ERROR_LABELS, string>>;
  /** Merged into the alert. */
  class?: string;
}

/** A failure from the store or from a click: better-hub's alert, one Dismiss. */
export const SigportError = component$<SigportErrorProps>((props) => (
  <p
    class={cx(
      'mt-3 flex items-start justify-between gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-xs leading-snug text-destructive',
      props.class,
    )}
    role="alert"
  >
    {props.message}
    <button
      type="button"
      class="shrink-0 cursor-pointer border-0 bg-transparent text-xs text-inherit underline underline-offset-2"
      onClick$={props.onDismiss$}
    >
      {props.labels?.dismiss ?? ERROR_LABELS.dismiss}
    </button>
  </p>
));
