// SoQL string literals (design section 7.4, 01:6.3).
// Query strings are built only from `quoteLiteral` output and fixed text.

/**
 * Wraps `s` in single quotes, with every single quote in `s` doubled.
 * Percent signs and underscores are kept as written: they are wildcards only in a LIKE pattern,
 * and design section 6 cuts the street core in the inventory pattern to A to Z, 0 to 9 and space.
 */
export function quoteLiteral(s: string): string {
  return `'${s.replaceAll("'", "''")}'`;
}

/**
 * The inverse of `quoteLiteral`. Used only by tests.
 * Throws unless `q` is exactly one literal: an opening quote, a closing quote,
 * and between them no single quote that is not doubled.
 */
export function readLiteral(q: string): string {
  if (q.length < 2 || !q.startsWith("'") || !q.endsWith("'")) {
    throw new Error('not a SoQL string literal');
  }
  const inner = q.slice(1, -1);
  if (inner.replaceAll("''", '').includes("'")) {
    throw new Error('not a SoQL string literal');
  }
  return inner.replaceAll("''", "'");
}
