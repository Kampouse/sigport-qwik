import { component$, useComputed$ } from '@builder.io/qwik';
import { create } from 'qrcode';

export interface SigportQrProps {
  /** The `nostrconnect://…` URL — a plain string, never a store object. */
  value: string;
  /** Pixel width of the drawing. */
  size?: number;
  /** Layout classes; the white plate stays, a code is not a code on black. */
  class?: string;
}

/** One SVG path covering every dark module, so the code is a single node. */
const qrGeometry = (value: string) => {
  const { modules } = create(value, { errorCorrectionLevel: 'M' });
  const count = modules.size;
  let d = '';
  for (let y = 0; y < count; y++) {
    for (let x = 0; x < count; x++) {
      if (modules.get(y, x)) d += `M${x} ${y}h1v1h-1z`;
    }
  }
  return { d, count };
};

/**
 * A pairing QR for a signer app.
 *
 * The value is a plain string prop, so this is safe to render from a signal
 * (the URI is reduced to JSON before it crosses into JSX) — no account or
 * adapter object ever reaches the component.
 */
export const SigportQr = component$<SigportQrProps>((props) => {
  // `qrcode` throws `No input text` on '', and this value IS '' for a moment:
  // the phone approving clears the pairing, so the panel re-renders holding no
  // code. An empty value draws nothing instead of throwing.
  const geometry = useComputed$(() =>
    props.value ? qrGeometry(props.value) : null,
  );
  const side = props.size ?? 208;
  const drawn = geometry.value;
  if (!drawn) return null;
  const box = drawn.count + 2;

  return (
    <svg
      class={props.class ?? 'block'}
      width={side}
      height={side}
      viewBox={`-1 -1 ${box} ${box}`}
      role="img"
      aria-label="Signer pairing QR code"
      shape-rendering="crispEdges"
    >
      <rect x={-1} y={-1} width={box} height={box} fill="#fff" />
      <path d={drawn.d} fill="#000" />
    </svg>
  );
});
