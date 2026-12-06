import {
  component$,
  useStore,
  useTask$,
  type JSXOutput,
  type QRL,
} from '@builder.io/qwik';

/**
 * Qwik 2's `Show` for Qwik 1, where `@builder.io/qwik` has none.
 *
 * `when$` runs inside `track(...)`, so the switch is reactive: the store moves
 * and the branch changes. Its RETURN VALUE is handed to `then$` / `else$` — the
 * branch never reads the store again, which is what stops the crash where a
 * guard passes and the body's own read (inlined into a lazy getter by the
 * optimizer) runs after the value went null.
 *
 * Both branches are `$`-suffixed props, so Qwik's JSX transform makes them
 * QRLs and they survive resumability. The value they receive must be JSON:
 * a class instance in a store cannot be serialized.
 */
export interface ShowProps<
  WHEN = unknown,
  THEN extends JSXOutput = JSXOutput,
  ELSE extends JSXOutput = JSXOutput,
> {
  /** Read the condition here; whatever it returns reaches the branch. */
  when$: QRL<() => WHEN> | (() => WHEN);
  /** Rendered with `when$`'s value when it is truthy. */
  then$: QRL<(when: WHEN) => THEN> | ((when: WHEN) => THEN);
  /** Rendered with `when$`'s value when it is falsy; nothing if omitted. */
  else$?: QRL<(when: WHEN) => ELSE> | ((when: WHEN) => ELSE);
}

export const Show = component$<ShowProps<any, any, any>>((props) => {
  const state = useStore<{ ready: boolean; on: boolean; value: unknown }>({
    ready: false,
    on: false,
    value: undefined,
  });

  useTask$(async ({ track }) => {
    const when = await track(() => props.when$());
    state.value = when;
    state.on = !!when;
    state.ready = true;
  });

  if (!state.ready) return null;
  return state.on
    ? props.then$(state.value)
    : props.else$
      ? props.else$(state.value)
      : null;
});
