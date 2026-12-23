/**
 * Every block, view and widget `identity-core` names is registered here.
 *
 * The Aurora add-on's `index.test.ts` checks the same lists against its own
 * configuration, so a block, a content-type view or a widget only one
 * frontend has fails one of the two.
 */
import { describe, expect, it } from 'vitest';

import {
  IDENTITY_BLOCKS,
  IDENTITY_CONTENT_TYPES,
  IDENTITY_WIDGETS,
} from '@plone-collective/identity-core';

import installBlocks from './blocks';
import installViews from './views';
import installWidgets from './widgets';

/**
 * Install the three configurations into an empty one.
 *
 * @returns The configuration afterwards.
 */
function configured(): any {
  const config: any = {
    blocks: { blocksConfig: {} },
    views: { contentTypesViews: {} },
    widgets: { widget: {} },
  };
  installBlocks(config);
  installViews(config);
  installWidgets(config);
  return config;
}

describe('registrations', () => {
  it.each(IDENTITY_BLOCKS)('registers the %s block', (id) => {
    expect(configured().blocks.blocksConfig[id]?.view).toBeTruthy();
  });

  it.each(IDENTITY_CONTENT_TYPES)('gives %s a view', (portalType) => {
    expect(configured().views.contentTypesViews[portalType]).toBeTruthy();
  });

  it.each(IDENTITY_WIDGETS)('registers the %s widget', (name) => {
    expect(configured().widgets.widget[name]).toBeTruthy();
  });
});
