import { describe, expect, it } from 'vitest';
import React from 'react';
import { render, screen } from '../../testing';

import ProfileHeader, { pictureUrl } from './ProfileHeader';

describe('pictureUrl', () => {
  it('prefers a scale to the original', () => {
    expect(
      pictureUrl({
        download: '/p/@@images/image',
        scales: {
          preview: { download: '/p/@@images/image/preview' },
          mini: { download: '/p/@@images/image/mini' },
        },
      }),
    ).toBe('/p/@@images/image/preview');
  });

  it('falls back to the original without scales', () => {
    expect(pictureUrl({ download: '/p/@@images/image' })).toBe(
      '/p/@@images/image',
    );
  });

  it('has nothing for a Profile without a picture', () => {
    expect(pictureUrl(null)).toBeNull();
  });
});

describe('ProfileHeader', () => {
  it('heads the page with the full name, then the description', () => {
    render(
      <ProfileHeader
        content={{
          id: 'alice',
          login: 'alice@example.com',
          fullname: 'Alice Liddell',
          description: 'Curiouser and curiouser.',
        }}
      />,
    );

    expect(screen.getByRole('heading').textContent).toBe('Alice Liddell');
    expect(screen.getByText('Curiouser and curiouser.')).toBeTruthy();
  });

  it('falls back to the login, then the userid, then a placeholder', () => {
    const { rerender } = render(
      <ProfileHeader content={{ id: 'alice', login: 'alice@example.com' }} />,
    );
    expect(screen.getByRole('heading').textContent).toBe('alice@example.com');

    rerender(<ProfileHeader content={{ id: 'alice' }} />);
    expect(screen.getByRole('heading').textContent).toBe('alice');

    rerender(<ProfileHeader content={{}} />);
    expect(screen.getByRole('heading').textContent).toBe('Unnamed user');
  });

  it('draws the picture, named after the person', () => {
    render(
      <ProfileHeader
        content={{
          fullname: 'Alice Liddell',
          image: { download: '/p/@@images/image' },
        }}
      />,
    );

    expect(screen.getByAltText('Alice Liddell').getAttribute('src')).toBe(
      '/p/@@images/image',
    );
  });

  it('puts what it is given under the heading, before the description', () => {
    render(
      <ProfileHeader content={{ fullname: 'Alice', description: 'About' }}>
        <p>Badge</p>
      </ProfileHeader>,
    );

    const texts = Array.from(document.querySelectorAll('h1, p')).map(
      (node) => node.textContent,
    );
    expect(texts).toEqual(['Alice', 'Badge', 'About']);
  });
});
