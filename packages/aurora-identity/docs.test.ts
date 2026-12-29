/**
 * The docs of each block (`*.block.md`) are served by `@blocks-schema` next to
 * its schema. These tests keep the docs of this add-on's blocks from drifting
 * from the blocks it registers.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { IDENTITY_BLOCKS } from '@plone-collective/identity-core';

const here = path.dirname(fileURLToPath(import.meta.url));

/** The `*.block.md` files of this add-on, as the endpoint collects them. */
function blockDocs(): { file: string; block: string; body: string }[] {
  return fs
    .readdirSync(here, { recursive: true, encoding: 'utf8' })
    .filter(
      (file) => file.endsWith('.block.md') && !file.includes('node_modules'),
    )
    .sort()
    .map((file) => {
      const markdown = fs.readFileSync(path.join(here, file), 'utf8');
      const block = markdown.match(/^---\nblock: *(\S+)\n---\n/m)?.[1] ?? '';
      const body = markdown.replace(/^---\n[\s\S]*?\n---\n/, '').trim();
      return { file, block, body };
    });
}

const docs = blockDocs();

describe('the docs of the blocks', () => {
  it.each(IDENTITY_BLOCKS)('has one docs file for the %s block', (block) => {
    const found = docs.filter((item) => item.block === block);
    expect(found.map((item) => item.file)).toHaveLength(1);
  });

  it('documents no block this add-on does not register', () => {
    const blocks = docs.map((item) => item.block);
    expect(blocks.sort()).toEqual([...IDENTITY_BLOCKS].sort());
  });

  it.each(docs)(
    '$file starts with its summary and has a JSON example',
    (doc) => {
      // The first paragraph is the description in the list of blocks
      expect(doc.body).toMatch(/^[A-Z]/);
      // The endpoint puts each block under a level 2 heading
      expect(doc.body).not.toMatch(/^#{1,2} /m);

      const example = doc.body.match(/```json\n([\s\S]*?)\n```/)?.[1];
      expect(example, 'a json example').toBeTruthy();
      expect(JSON.parse(example as string)['@type']).toBe(doc.block);
    },
  );
});
