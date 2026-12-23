/**
 * What jsdom lacks that this package's components reach for.
 *
 * React Aria reads its CSP nonce from a `<meta>` tag when a modal mounts, and
 * builds the selector with `CSS.escape`, which jsdom does not define. Browsers
 * all do, so only the tests need it.
 */
if (typeof globalThis.CSS?.escape !== 'function') {
  const escape = (value: string) =>
    String(value).replace(/[^a-zA-Z0-9_ -￿-]/g, '\\$&');
  globalThis.CSS = { ...globalThis.CSS, escape } as typeof CSS;
}
