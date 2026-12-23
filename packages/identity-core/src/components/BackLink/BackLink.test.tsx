import { describe, expect, it } from 'vitest';
import React from 'react';
import { render, screen } from '../../testing';

import BackLink from './BackLink';

describe('BackLink', () => {
  it('leads back to where it is told', () => {
    render(<BackLink href="/news" />);

    const link = screen.getByRole('link', { name: 'Back to the site' });
    expect(link.getAttribute('href')).toBe('/news');
  });
});
