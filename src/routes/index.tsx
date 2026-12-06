import { component$ } from "@builder.io/qwik";
import type { DocumentHead } from "@builder.io/qwik-city";
import { AccountGate } from "~/components/account-gate";
import { useSigport } from "~/lib/use-sigport";

export default component$(() => {
  // Each component subscribes to the same module singleton itself: a callback
  // prop written by a QRL inside another QRL never re-renders the parent.
  const { view } = useSigport();

  return (
    <main class="page">
      <h1>Sigport × Qwik</h1>
      <p class="lede">Nostr sign-in on the headless API — no framework binding.</p>

      <AccountGate pubkey={view.value.activePubkey ?? ""} />

    </main>
  );
});

export const head: DocumentHead = {
  title: "Sigport × Qwik",
  meta: [{ name: "description", content: "Nostr sign-in on the raw Sigport API" }],
};
