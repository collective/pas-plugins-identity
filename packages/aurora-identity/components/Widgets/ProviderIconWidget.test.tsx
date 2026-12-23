import { describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';

import ProviderIconWidget from './ProviderIconWidget';

const SVG = '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0"/></svg>';
const ENVELOPE = `filenameb64:${btoa('icon.svg')};datab64:${btoa(SVG)}`;

/**
 * Render the widget as the form registry does.
 *
 * @param props The props to change.
 * @returns The change handler.
 */
function renderWidget(props: Record<string, unknown> = {}) {
  const onChange = vi.fn();
  render(
    <ProviderIconWidget
      name="icon"
      label="Icon"
      value=""
      onChange={onChange}
      onBlur={() => {}}
      {...props}
    />,
  );
  return onChange;
}

describe('ProviderIconWidget', () => {
  it('inlines a stored icon, as the login button does', () => {
    renderWidget({ value: ENVELOPE });

    const preview = screen.getByTestId('provider-icon-preview');
    expect(preview.querySelector('svg')).not.toBeNull();
    expect(screen.getByText('Replace existing file')).toBeTruthy();
  });

  it("shows the driver's icon while nothing is uploaded", () => {
    renderWidget({ default_icon: SVG });

    expect(
      screen.getByTestId('provider-icon-default').querySelector('svg'),
    ).not.toBeNull();
    expect(
      screen.getByText("The driver's icon, used until one is uploaded."),
    ).toBeTruthy();
  });

  it('previews a file just chosen as an image, never inlined', async () => {
    // Nothing has sanitized it yet: inlined, its handlers would run.
    const Form = () => {
      const [value, setValue] = useState('');
      return (
        <ProviderIconWidget
          name="icon"
          label="Icon"
          value={value}
          onChange={(next) => setValue(next ?? '')}
          onBlur={() => {}}
        />
      );
    };
    render(<Form />);
    const input = document.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;

    fireEvent.change(input, {
      target: {
        files: [new File([SVG], 'icon.svg', { type: 'image/svg+xml' })],
      },
    });

    const preview = await screen.findByTestId('provider-icon-preview');
    expect(preview.querySelector('img')?.getAttribute('src')).toBe(
      `data:image/svg+xml;base64,${btoa(SVG)}`,
    );
    expect(preview.querySelector('svg')).toBeNull();
  });

  it('removes an icon by emptying the field', () => {
    const onChange = renderWidget({ value: ENVELOPE });

    fireEvent.click(screen.getByText('Remove'));

    expect(onChange).toHaveBeenCalledWith('');
  });
});
