import {
  useContext,
  useComputed$,
  useSignal,
  useVisibleTask$,
} from '@builder.io/qwik';
import {
  describeCatalog,
  describeRows,
  type CatalogRow,
  type RelayCheck,
  type Row,
  type Screen,
  type SigportState,
  type View,
} from '@sigport/core';
import { DEFAULT_SCOPE, session } from './session';

/** The slice of a session these helpers read. */
type SigportLike = ReturnType<typeof session>;

/** The pairing code a signer app (Primal, Clave, Amber…) scans. */
export interface SigportPairing {
  /** `null` while the relays are still being checked. */
  uri: string | null;
  relay: string | null;
  checks: readonly { url: string; status: RelayCheck['status'] }[];
}

/**
 * Everything the UI is allowed to know about the session.
 *
 * Neither `SigportState` nor an `IAccount` may sit in a signal: accounts hold
 * signers (class instances), and Qwik drops class instances from the serialized
 * state silently — the page renders, then every click dies. The store is reduced
 * to plain JSON here; `rows` and `catalog` are described from the live session.
 */
export interface SigportView {
  status: SigportState['status'];
  busy: boolean;
  error: string | null;
  /** Which screen the store asks for: list, an adapter's view, catalog, relays. */
  screen: Screen['name'];
  /** The account the unlock screen is about, when it is open. */
  screenAccount: string | null;
  pairing: SigportPairing | null;
  /** The account that can sign now — throwaways included. */
  activePubkey: string | null;
  /** Remembered accounts, throwaways left out. */
  accountPubkeys: readonly string[];
}

/**
 * An adapter's own screen, reduced to plain JSON.
 *
 * `View` carries `run` callbacks; those must never cross into JSX (Qwik cannot
 * serialize a function inside a prop), so only ids, labels and field data do.
 */
export interface SigportScreenView {
  title: string;
  lede: string | null;
  note: string | null;
  fields: readonly {
    name: string;
    label: string;
    type: 'text' | 'password';
    placeholder: string | null;
    mono: boolean;
    value: string;
  }[];
  actions: readonly {
    id: string;
    label: string;
    primary: boolean;
    needs: readonly string[];
  }[];
}

export interface SigportCatalog {
  shown: readonly CatalogRow[];
  hidden: readonly CatalogRow[];
  more?: string;
}

const EMPTY: SigportView = {
  status: 'idle',
  busy: false,
  error: null,
  screen: 'list',
  screenAccount: null,
  pairing: null,
  activePubkey: null,
  accountPubkeys: [],
};

const NO_CATALOG: SigportCatalog = { shown: [], hidden: [] };
const NO_SCREEN: SigportScreenView = {
  title: '',
  lede: null,
  note: null,
  fields: [],
  actions: [],
};

/** Module scope: a QRL may statically import this, but never capture a closure. */
const viewOf = (store: SigportLike, state: SigportState): SigportView => ({
  status: state.status,
  busy: state.busy,
  error: state.error,
  screen: state.screen.name,
  screenAccount: state.screen.name === 'unlock' ? state.screen.account : null,
  pairing: state.pairing
    ? {
        uri: state.pairing.uri,
        relay: state.pairing.relay ?? null,
        checks: (state.pairing.checks ?? []).map((check) => ({
          url: check.url,
          status: check.status,
        })),
      }
    : null,
  // `state.accounts` is what is REMEMBERED; a guest/throwaway sign-in only
  // shows up on applesauce's account manager.
  activePubkey: store.manager.active?.pubkey ?? null,
  accountPubkeys: state.accounts.map((account) => account.pubkey),
});

const screenViewOf = (
  store: SigportLike,
  state: SigportState,
): SigportScreenView | null => {
  if (state.screen.name !== 'view') return null;
  const view: View | undefined = store.viewOf(state.screen.adapter);
  if (!view) return null;
  return {
    title: view.title,
    lede: view.lede ?? null,
    note: view.note ?? null,
    fields: (view.fields ?? []).map((field) => ({
      name: field.name,
      label: field.label,
      type: field.type ?? 'text',
      placeholder: field.placeholder ?? null,
      mono: field.mono ?? false,
      value: field.value ?? '',
    })),
    actions: (view.actions ?? []).map((action) => ({
      id: action.id,
      label: action.label,
      primary: action.primary ?? false,
      needs: action.needs ?? [],
    })),
  };
};

const catalogOf = (store: SigportLike, state: SigportState): SigportCatalog =>
  state.screen.name === 'catalog'
    ? describeCatalog(store, state.screen.adapter, state, { limit: 8 })
    : NO_CATALOG;

/**
 * Waits until a relay answers and the pairing code exists.
 *
 * `state.pairing.uri` is `null` while relays are checked, so a tap that opens
 * the app has to wait for the code instead of handing over a download page.
 * Module scope on purpose: this is a plain async function, not a QRL — no signal
 * or prop is captured, only the module singleton.
 */
export const waitForPairingUri = async (
  timeoutMs = 15000,
  scope = DEFAULT_SCOPE,
): Promise<string | null> => {
  const started = Date.now();
  for (;;) {
    const uri = session(scope).getState().pairing?.uri ?? null;
    if (uri) return uri;
    if (Date.now() - started >= timeoutMs) return null;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
};

export const useSigport = (scope: string = DEFAULT_SCOPE) => {
  // The scope is a plain string, so it survives serialization. The instance
  // must NEVER be captured by this hook's QRLs: a handler that closed over
  // `store` failed the SSG with `Code(3) [Function: detect]` (the serializer
  // walking a live `Sigport`), so every task body calls `session(scope)`.
  const view = useSignal<SigportView>(EMPTY);
  const rows = useSignal<{ shown: readonly Row[]; others: readonly Row[] }>({
    shown: [],
    others: [],
  });
  const catalog = useSignal<SigportCatalog>(NO_CATALOG);
  const screenView = useSignal<SigportScreenView | null>(null);

  // The task body is inlined on purpose: a component-scope helper captured by
  // this QRL kills the prerender with QWIK ERROR Code(3).
  // `strategy: 'document-ready'` — the panel is above the fold, so run as soon as
  // the document is ready; the default waits for an intersection observer, which
  // never fires in a headless viewport. Never leave the panel on a spinner —
  // surface any failure verbatim.
  // The card is above the fold, so it runs at document-ready: the default
  // intersection-observer strategy never fires in a headless viewport.
  // eslint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(
    async ({ cleanup }) => {
      const store = session(scope);
      try {
        view.value = viewOf(store, store.getState());
        rows.value = describeRows(store, store.getState());
        catalog.value = catalogOf(store, store.getState());
        screenView.value = screenViewOf(store, store.getState());

        // Detection reads the page, so it only runs here — never in a loader.
        await store.detect();

        view.value = viewOf(store, store.getState());
        rows.value = describeRows(store, store.getState());
        catalog.value = catalogOf(store, store.getState());
        screenView.value = screenViewOf(store, store.getState());
      } catch (error) {
        view.value = {
          ...EMPTY,
          error: `sign-in panel failed: ${(error as Error)?.message ?? String(error)}`,
        };
        return;
      }

      const refresh = () => {
        const state = store.getState();
        view.value = viewOf(store, state);
        rows.value = describeRows(store, state);
        catalog.value = catalogOf(store, state);
        screenView.value = screenViewOf(store, state);
      };

      // `subscribe` returns its unsubscribe — exactly the task's cleanup. The write
      // is SYNCHRONOUS: a deferred one (setTimeout) updated these signals and
      // never re-rendered the component that owns them (measured: `[sub] write
      // list` logged, no `[render]` followed and the panel stayed on screen).
      const stopState = store.subscribe(refresh);

      // A sign-in that finishes later (bunker, wallet) changes the manager first.
      const stopActive = store.manager?.active$?.subscribe(refresh);

      cleanup(() => {
        stopState();
        stopActive?.unsubscribe();
      });
    },
    { strategy: 'document-ready' },
  );

  // Nullable store fields are reduced to NON-NULLABLE computed signals. The
  // optimizer turns a body local (`const code = state.pairing`) back into a lazy
  // getter over the raw read — `i(l => l.pairing.uri, [e])` — which crashed
  // again with `l.pairing is null` when the phone approved. A computed read
  // (`pairingUri.value`) can never hand out null, so inlining is harmless.
  const pairingUri = useComputed$(() => view.value.pairing?.uri ?? '');
  const hasPairing = useComputed$(() => view.value.pairing !== null);
  const screen = useComputed$(() => screenView.value ?? NO_SCREEN);
  const hasScreen = useComputed$(() => screenView.value !== null);

  return {
    view,
    rows,
    catalog,
    screenView,
    pairingUri,
    hasPairing,
    screen,
    hasScreen,
  };
};
