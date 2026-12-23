import { describe, expect, it } from 'vitest';

import { base64Utf8, envelopeOf, iconData, iconSource } from './iconEnvelope';

const SVG = '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0"/></svg>';
const ENVELOPE = `filenameb64:${btoa('icon.svg')};datab64:${btoa(SVG)}`;

/**
 * The file name an envelope carries, decoded as the backend decodes it.
 *
 * @param envelope The envelope.
 * @returns The name.
 */
function nameIn(envelope: string): string {
  const encoded = /^filenameb64:([^;]*);/.exec(envelope)?.[1] ?? '';
  const bytes = Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0));
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

describe('iconSource', () => {
  it('reads the document out of the envelope', () => {
    expect(iconSource(ENVELOPE)).toBe(SVG);
  });

  it('is empty for a value that is not an envelope', () => {
    expect(iconSource('')).toBe('');
    expect(iconSource(undefined)).toBe('');
    expect(iconSource('<svg/>')).toBe('');
  });

  it('is empty rather than throwing on an undecodable payload', () => {
    // A field that cannot be decoded shows empty and is uploaded again. A
    // crash here would take the whole provider form with it.
    expect(iconSource('filenameb64:aaa;datab64:!!!not base64!!!')).toBe('');
  });
});

describe('iconData', () => {
  it('is the file, still in base64', () => {
    expect(iconData(ENVELOPE)).toBe(btoa(SVG));
  });

  it('is empty for a value that is not an envelope', () => {
    expect(iconData('<svg/>')).toBe('');
  });
});

describe('the envelope', () => {
  it('encodes a name as its UTF-8 bytes', () => {
    // What `plone.formwidget.namedfile` decodes it as.
    expect(base64Utf8('ícone.svg')).toBe(btoa('\xc3\xadcone.svg'));
  });

  it('carries any name, Latin-1 or not', () => {
    const envelope = envelopeOf(
      '门户 ícone.svg',
      `data:image/svg+xml;base64,${btoa(SVG)}`,
    );

    expect(nameIn(envelope as string)).toBe('门户 ícone.svg');
  });

  it('is null for a data URL that is not base64', () => {
    expect(envelopeOf('a.svg', 'data:image/svg+xml,<svg/>')).toBeNull();
  });
});
