import { component$ } from "@builder.io/qwik";
import type { DocumentHead } from "@builder.io/qwik-city";
import { AccountGate } from "~/components/account-gate";
import { useSigport } from "~/lib/use-sigport";

export default component$(() => {
  // Every component that calls the hook subscribes to the same module singleton,
  // so a sign-in anywhere updates the whole page. A callback prop does NOT: a
  // write to a parent's signal from a QRL invoked inside another QRL does not
  // re-render the parent.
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
