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
 * the person typing.
 */
export const SigportViewScreen = component$<SigportViewScreenProps>((props) => (
  <div class="sigport-view">
    <h3>{props.view.title}</h3>
    {props.view.lede && <p class="sigport-note">{props.view.lede}</p>}

    {props.view.fields.map((field) => (
      <label key={field.name} class="sigport-view-field">
        <span>{field.label}</span>
        <input
          name={field.name}
          type={field.type}
          value={field.value}
          placeholder={field.placeholder ?? undefined}
          autocomplete="off"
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

    {props.view.note && <p class="sigport-note">{props.view.note}</p>}

    <SigportButton label="Back" onClick$={props.onBack$} />
  </div>
));
