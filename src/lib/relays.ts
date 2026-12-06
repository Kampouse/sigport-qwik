/**
 * Relays to pair a signer app through.
 *
 * The adapter's own list is `relay.nsec.app`, `relay.damus.io`, `nos.lol`; two
 * of those never answer a WebSocket from some networks (browser reaches them
 * over TCP but the WSS handshake dies), so the app would sit on "waiting for a
 * relay" forever and never show a QR. These five answered a raw
 * `new WebSocket()` from the page — the same probe the pairing uses.
 */
export const PAIRING_RELAYS: readonly string[] = [
  'wss://relay.primal.net',
  'wss://relay.ditto.pub',
  'wss://relay.snort.social',
  'wss://purplepag.es',
  'wss://relay.nostr.net',
  'wss://relay.damus.io',
  'wss://relay.nsec.app',
  'wss://nos.lol',
];
