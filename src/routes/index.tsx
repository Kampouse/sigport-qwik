import { component$ } from "@builder.io/qwik";
import type { DocumentHead } from "@builder.io/qwik-city";
import { AccountGate } from "~/components/account-gate";
import { useSigport } from "~/lib/use-sigport";

export default component$(() => {
  // Each component subscribes to the same module singleton itself: a callback
  // prop written by a QRL inside another QRL never re-renders the parent.
  const { view } = useSigport();

  return (
    <main class="mx-auto max-w-[380px] px-6 pt-[88px] pb-16">
      <h1 class="mb-1.5 text-2xl leading-tight font-semibold tracking-tight">
        Sign in
      </h1>
      <p class="mb-7 text-sm text-neutral-500 dark:text-neutral-400">
        to continue to Sigport — a wallet, a passkey or a signer app.
      </p>

      <AccountGate pubkey={view.value.activePubkey ?? ""} />
    </main>
  );
});

export const head: DocumentHead = {
  title: "Sigport × Qwik",
  meta: [{ name: "description", content: "Nostr sign-in on the raw Sigport API" }],
};
