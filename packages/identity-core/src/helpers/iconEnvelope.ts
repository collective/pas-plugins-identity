/**
 * The value a provider's icon field holds, and how to read and write it.
 *
 * The field is an ordinary `schema.Bytes`, sent and read in the
 * `filenameb64:<name>;datab64:<bytes>` envelope Plone stores `site_logo` in.
 * The name is encoded as UTF-8, which is how `plone.formwidget.namedfile`
 * decodes it: `btoa` on the name itself throws for a name outside Latin-1
 * and writes an accented Latin-1 name as bytes the backend refuses.
 *
 * Both frontends' icon widgets read and write it through these.
 * @module helpers/iconEnvelope
 */

/** The envelope: the file name, then the file, each in base64. */
export const ICON_ENVELOPE = /^filenameb64:([^;]*);datab64:(.*)$/;

/**
 * What the file picker offers. A courtesy, not a check: the backend refuses
 * anything but SVG on the field constraint, and says why.
 */
export const ICON_ACCEPTED = ['image/svg+xml', '.svg'];

/**
 * Read the SVG source out of a stored value.
 *
 * @param value The field value, either an envelope or empty.
 * @returns The source, or an empty string when there is nothing to draw.
 */
export function iconSource(value: unknown): string {
  const match = ICON_ENVELOPE.exec(String(value ?? ''));
  if (!match) {
    return '';
  }
  try {
    // `atob` gives one byte per character, which is not the same as UTF-8
    // text: an icon carrying a non-ASCII character in a title would come back
    // mojibake without this step.
    const bytes = Uint8Array.from(atob(match[2]), (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    // A value that is not decodable is not a crash: the field shows empty and
    // the operator uploads again.
    return '';
  }
}

/**
 * The file part of an envelope, still in base64.
 *
 * @param value The field value.
 * @returns The base64 of the file, or an empty string.
 */
export function iconData(value: unknown): string {
  return ICON_ENVELOPE.exec(String(value ?? ''))?.[2] ?? '';
}

/**
 * Encode text as the base64 of its UTF-8 bytes.
 *
 * @param text Any text, a file name included.
 * @returns The base64, which `atob` and Python's `b64decode` both read back
 *   as those bytes.
 */
export function base64Utf8(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary);
}

/**
 * Wrap a file read as a data URL in the envelope the field stores.
 *
 * @param name The file's name.
 * @param dataUrl What `FileReader.readAsDataURL` gave.
 * @returns The envelope, or null when the data URL is not base64.
 */
export function envelopeOf(name: string, dataUrl: string): string | null {
  const parsed = /^data:[^,]*;base64,(.*)$/.exec(dataUrl);
  return parsed ? `filenameb64:${base64Utf8(name)};datab64:${parsed[1]}` : null;
}
