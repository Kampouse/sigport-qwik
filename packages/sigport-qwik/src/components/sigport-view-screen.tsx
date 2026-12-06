import { component$, type PropFunction } from '@builder.io/qwik';
import type { SigportScreenView } from '../use-sigport';
import { SigportButton } from './sigport-button';
import { cx } from '../cx';

export const VIEW_LABELS = { back: 'Back' } as const;

export interface SigportViewScreenProps {
  /** Plain JSON: `run` callbacks never cross into JSX. */
  view: SigportScreenView;
  onRun$: PropFunction<(actionId: string) => void>;
  onBack$: PropFunction<() => void>;
  /** Copy overrides, keyed as `VIEW_LABELS`. */
  labels?: Partial<Record<keyof typeof VIEW_LABELS, string>>;
  /** Merged into the screen's root. */
  class?: string;
}

/**
 * One adapter's own screen: passkey, a local identity, a password, a custom
 * signer. Rendered from a PROP so the whole form is redrawn when the store
 * moves from one screen to the next.
 *
 * The inputs are deliberately uncontrolled and read at click time by the parent:
 * an adapter's screen changes underneath, and a controlled value would fight
 * the person typing. `data-sigport-field` is the attribute `run` queries.
 */
export const SigportViewScreen = component$<SigportViewScreenProps>((props) => (
  <div class={cx('mt-1', props.class)}>
    <h3 class="mt-5 text-[15px] font-semibold text-foreground">
      {props.view.title}
    </h3>
    {props.view.lede && (
      <p class="mt-3 text-xs text-muted-foreground">{props.view.lede}</p>
    )}

    {props.view.fields.map((field) => (
      <label
        key={field.name}
        data-sigport-field
        class="mt-3 block text-xs text-muted-foreground"
      >
        <span>{field.label}</span>
        <input
          name={field.name}
          type={field.type}
          value={field.value}
          placeholder={field.placeholder ?? undefined}
          autocomplete="off"
          class="mt-1.5 h-10 w-full rounded-md border border-input bg-background px-3 font-sans text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
        />
      </label>
    ))}

    {props.view.actions.map((action) => (
      <SigportButton
        key={action.id}
        label={action.label}
        primary={action.primary}
        onClick$={() => props.onRun$(action.id)}
      />
    ))}

    {props.view.note && (
      <p class="mt-3 text-xs text-muted-foreground">{props.view.note}</p>
    )}

    <SigportButton
      label={props.labels?.back ?? VIEW_LABELS.back}
      onClick$={props.onBack$}
    />
  </div>
));
