import { component$, type PropFunction } from '@builder.io/qwik';
import { PAIRING_RELAYS } from '~/lib/relays';

export interface SigportRelaysProps {
  /** Re-pair through this relay — a QRL, so the click stays a gesture. */
  onUse$: PropFunction<(url: string) => void>;
}

/** The relay picker under a pairing: which one to make the code through. */
export const SigportRelays = component$<SigportRelaysProps>((props) => (
  <>
    <p class="sigport-note">Or pair through a relay that answers:</p>
    <div class="sigport-relays">
      {PAIRING_RELAYS.map((url) => (
        <button
          key={url}
          type="button"
          class="sigport-relay"
          onClick$={() => props.onUse$(url)}
        >
          {url.replace(/^wss:\/\//, '')}
        </button>
      ))}
    </div>
  </>
));
