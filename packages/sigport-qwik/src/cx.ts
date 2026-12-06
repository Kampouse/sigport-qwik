/**
 * Join class names, dropping the falsy ones — arrays included.
 *
 * Every component takes a `class` prop and merges it through this, so a host can
 * restyle the card without forking it. A merge, not a replace: the shape
 * (padding, radius, row height) has to survive or the component stops looking
 * like itself.
 */
export type ClassValue = string | false | null | undefined | ClassValue[];

const flatten = (value: ClassValue): string => {
  if (Array.isArray(value)) return value.map(flatten).join(' ');
  return typeof value === 'string' ? value : '';
};

export const cx = (...parts: ClassValue[]): string =>
  parts.map(flatten).filter(Boolean).join(' ');
