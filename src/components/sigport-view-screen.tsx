import { component$, type PropFunction } from '@builder.io/qwik';
import type { SigportScreenView } from '~/lib/use-sigport';
import { SigportButton } from './sigport-button';

export interface SigportViewScreenProps {
  /** Plain JSON: `run` callbacks never cross into JSX. */
  view: SigportScreenView;
  onRun$: PropFunction<(actionId: string) => void>;
  onBack$: PropFunction<() => void>;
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
  <div class="mt-1">
    <h3 class="mt-5 text-[15px] font-semibold">{props.view.title}</h3>
    {props.view.lede && (
      <p class="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
        {props.view.lede}
      </p>
    )}

    {props.view.fields.map((field) => (
      <label
        key={field.name}
        data-sigport-field
        class="mt-3 block text-xs text-neutral-500 dark:text-neutral-400"
      >
        <span>{field.label}</span>
        <input
          name={field.name}
          type={field.type}
          value={field.value}
          placeholder={field.placeholder ?? undefined}
          autocomplete="off"
          class="mt-1.5 h-10 w-full rounded-lg border border-neutral-200 bg-white px-3 font-sans text-sm text-black outline-none focus:border-black dark:border-neutral-800 dark:bg-black dark:text-white dark:focus:border-white"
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
      <p class="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
        {props.view.note}
      </p>
    )}

    <SigportButton label="Back" onClick$={props.onBack$} />
  </div>
));
