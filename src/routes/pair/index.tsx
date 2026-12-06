import { component$ } from '@builder.io/qwik';
import { SigportLogin, useSigport } from '@jemartel01/sigport-qwik';

/** A card that reads one scope. */
const Card = component$<{ id: string; label: string }>((props) => {
  const { view } = useSigport(props.id);
  const pubkey = view.value.activePubkey;

  return (
    <section data-card={props.id}>
      <h2 class="mb-2 text-sm font-medium">{props.label}</h2>
      {pubkey ? (
        <p class="text-xs text-muted-foreground" data-signed={props.id}>
          {props.id}: signed in as {pubkey.slice(0, 8)}…
        </p>
      ) : (
        <SigportLogin appName={`Card ${props.id}`} scope={props.id} />
      )}
      <p class="mt-2 text-[11px] text-muted-foreground">
        scope {props.id} · {view.value.status}
      </p>
    </section>
  );
});

/** Two independent sign-ins on one page. */
export default component$(() => (
  <main class="mx-auto mt-22 flex w-[380px] max-w-full flex-col gap-6 px-4">
    <h1 class="text-2xl font-semibold">Two scopes</h1>
    <Card id="a" label="First account" />
    <Card id="b" label="Second account" />
  </main>
));
