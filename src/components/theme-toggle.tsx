import { $, component$, useSignal, useVisibleTask$ } from '@builder.io/qwik';

const SUN = [
  'M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12Z',
  'M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
];
const MOON = ['M21 12.8A8.5 8.5 0 1 1 11.2 3a6.5 6.5 0 0 0 9.8 9.8Z'];

/**
 * The `html.dark` switch, as better-hub has it: a stored choice wins, the
 * system preference is the default, and the class is what `dark:` follows.
 *
 * `useVisibleTask$` only reads the class once to pick the icon — the flip
 * itself is a synchronous class change, so nothing here waits for a render.
 */
export const ThemeToggle = component$(() => {
  const dark = useSignal(false);

  useVisibleTask$(() => {
    dark.value = document.documentElement.classList.contains('dark');
  });

  const flip = $(() => {
    const next = !document.documentElement.classList.contains('dark');
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem('sigport-theme', next ? 'dark' : 'light');
    } catch {
      // Storage can be denied; the class is the source of truth either way.
    }
    dark.value = next;
  });

  return (
    <button
      type="button"
      class="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border border-transparent text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      aria-label={dark.value ? 'Switch to light theme' : 'Switch to dark theme'}
      onClick$={flip}
    >
      <svg class="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
        {(dark.value ? SUN : MOON).map((path, index) => (
          <path
            key={index}
            d={path}
            fill="none"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
          />
        ))}
      </svg>
    </button>
  );
});
