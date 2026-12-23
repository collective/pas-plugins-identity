/**
 * Upload the SVG a login button is drawn with: the `provider_icon` widget.
 *
 * The backend asks for it by name on the provider's `icon` field. It reads
 * and writes the same envelope as the Volto add-on's widget, through
 * `identity-core`'s `iconEnvelope`, so the field stays an ordinary
 * `schema.Bytes` either frontend can edit.
 *
 * **A stored icon is inlined,** as the login button inlines it: the backend
 * sanitized it when it was stored. **A file just chosen is not stored yet,**
 * and nothing has sanitized it, so it is previewed as an image, which never
 * runs anything, until the form is saved. Refusing a non-SVG file is the
 * backend's job, on the field constraint; the picker's filter is a courtesy.
 * @module components/Widgets/ProviderIconWidget
 */
import { useId, useState } from 'react';
import type { ReactNode } from 'react';
import { FileTrigger } from 'react-aria-components';
import { Button, Description, Label } from '@plone/quanta';
import type { FormWidgetProps } from '@plone/types';
import {
  ICON_ACCEPTED,
  envelopeOf,
  iconData,
  iconSource,
  providerIconMessages as messages,
  useIdentityUI,
} from '@plone-collective/identity-core';

import AuroraIdentityUI from '../IdentityUI/AuroraIdentityUI';

import '../ControlPanel/ControlPanel.css';

export type ProviderIconWidgetProps = FormWidgetProps<string | null> & {
  /**
   * The chosen driver's icon, which the login button draws while nothing is
   * uploaded. `providerSchema` puts it on the field.
   */
  default_icon?: string;
};

/**
 * The widget's body, inside the add-on's translations.
 *
 * @param props The widget contract.
 * @returns The field.
 */
function Field({
  value,
  onChange,
  label,
  description,
  required,
  disabled,
  readOnly,
  invalid,
  errorMessage,
  className,
  default_icon: defaultIcon,
}: ProviderIconWidgetProps) {
  const { t } = useIdentityUI();
  const id = useId();
  // The envelope this widget produced from a file just chosen. While the
  // field still holds it, nothing has sanitized it.
  const [chosen, setChosen] = useState<string | null>(null);
  const editable = !disabled && !readOnly;
  const source = iconSource(value);
  const fresh = Boolean(value) && value === chosen;

  const onSelect = (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const envelope = envelopeOf(file.name, String(reader.result ?? ''));
      if (envelope) {
        setChosen(envelope);
        onChange(envelope);
      }
    };
    reader.readAsDataURL(file);
  };

  let preview: ReactNode = null;
  if (source && fresh) {
    preview = (
      <div
        className="identity-provider-icon__preview"
        data-testid="provider-icon-preview"
      >
        <img
          src={`data:image/svg+xml;base64,${iconData(value)}`}
          alt={t(messages.preview)}
        />
      </div>
    );
  } else if (source) {
    preview = (
      <div
        className="identity-provider-icon__preview"
        data-testid="provider-icon-preview"
        // A stored icon: the backend sanitized it on assignment, and this is
        // the same document the login button inlines.
        dangerouslySetInnerHTML={{ __html: source }}
      />
    );
  } else if (defaultIcon) {
    preview = (
      <>
        <div
          className="identity-provider-icon__preview"
          data-testid="provider-icon-default"
          // Served by `@identity-drivers`, sanitized on the backend the way
          // an upload is, and what the login button draws right now.
          dangerouslySetInnerHTML={{ __html: defaultIcon }}
        />
        <Description>{t(messages.byDefault)}</Description>
      </>
    );
  }

  return (
    <div
      className={`identity-provider-icon ${className ?? ''}`}
      data-required={required || undefined}
      data-invalid={invalid || undefined}
    >
      {label ? <Label id={id}>{label}</Label> : null}
      {preview}
      <div
        className="identity-provider-icon__buttons"
        role="group"
        aria-labelledby={label ? id : undefined}
      >
        <FileTrigger acceptedFileTypes={ICON_ACCEPTED} onSelect={onSelect}>
          <Button isDisabled={!editable}>
            {t(source ? messages.replace : messages.choose)}
          </Button>
        </FileTrigger>
        {source ? (
          <Button isDisabled={!editable} onPress={() => onChange('')}>
            {t(messages.remove)}
          </Button>
        ) : null}
      </div>
      <Description>{description || t(messages.hint)}</Description>
      {invalid && errorMessage ? (
        <p className="identity-error" role="alert">
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}

/**
 * The widget, as the form registry renders it.
 *
 * @param props The widget contract.
 * @returns The field, inside the add-on's translations.
 */
export default function ProviderIconWidget(props: ProviderIconWidgetProps) {
  return (
    <AuroraIdentityUI>
      <Field {...props} />
    </AuroraIdentityUI>
  );
}
