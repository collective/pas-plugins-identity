/**
 * The userid of the account page a Manager opened.
 * @module helpers/userAccount
 */

/**
 * The userid a route match carries, as the userid it names.
 *
 * Both routers hand back a segment they have only half decoded: they turn
 * `%20` into a space but leave `%2F` alone, since a decoded slash would no
 * longer be one segment. `endpoints.userAccount` escapes what it is given,
 * so passing that through unchanged encodes the `%` a second time and asks
 * the backend for a userid nobody has.
 *
 * @param value The raw route parameter.
 * @returns The userid, or the value unchanged when it is not valid escaping
 *   -- a userid may legitimately contain a bare `%`, and refusing to render
 *   the page over it would be worse than asking for it verbatim.
 */
export function decodeUserid(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
