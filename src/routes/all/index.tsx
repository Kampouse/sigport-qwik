import { component$ } from '@builder.io/qwik';
import type { DocumentHead } from '@builder.io/qwik-city';
import { SigportSignIn } from '~/components/sigport-signin';
import { ThemeToggle } from '~/components/theme-toggle';

/**
 * The long way round: every row the store planned, "Other ways" included.
 *
 * `/` is the product choice (`AccountGate` → four rows + the QR). This route is
 * for an app that wants the whole list — same components, same store, its own
 * page, so the two kits never share a page and never double-mount the screens.
 */
export default component$(() => (
  <main class="mx-auto max-w-[380px] px-6 pt-20 pb-16">
    <div class="mb-10 flex items-center justify-between">
      <span class="text-sm font-medium text-foreground">Sigport</span>
      <ThemeToggle />
    </div>

    <h1 class="mb-1.5 text-2xl leading-tight font-semibold tracking-tight">
      All the ways
    </h1>
    <p class="mb-7 text-sm text-muted-foreground">
      Every method this browser found, and the signer apps.
    </p>

    <SigportSignIn />
  </main>
));

export const head: DocumentHead = {
  title: 'Sigport — all the ways to sign in',
  meta: [
    {
      name: 'description',
      content:
        'Every sign-in method this browser found, on the raw Sigport API',
    },
  ],
};
