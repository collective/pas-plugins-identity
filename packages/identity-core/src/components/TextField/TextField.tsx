/**
 * A labelled text input, built from React Aria's parts.
 *
 * It was `@plone/components`' own, which 5.0.0-alpha.10, the version Plone
 * Aurora 1.0.0-alpha.38 installs, no longer has. This is the same markup and
 * the same class names, so both frontends render it as they did: Volto, whose
 * `@plone/components` still has it, and Aurora, whose no longer does.
 * @module components/TextField/TextField
 */
import React from 'react';
import {
  FieldError,
  Input,
  Label,
  Text,
  TextField as RACTextField,
  type TextFieldProps as RACTextFieldProps,
  type ValidationResult,
} from 'react-aria-components';

import './TextField.css';

export interface TextFieldProps extends RACTextFieldProps {
  label?: string;
  description?: string;
  errorMessage?: string | ((validation: ValidationResult) => string);
  placeholder?: string;
}

/**
 * A text input with its label, description and validation message.
 *
 * @param props React Aria's `TextField` props, and the label, description and
 *   error message to render around the input.
 * @returns The field.
 */
export default function TextField({
  label,
  description,
  errorMessage,
  ...props
}: TextFieldProps) {
  return (
    <RACTextField {...props}>
      <Label>{label}</Label>
      <Input />
      {description && <Text slot="description">{description}</Text>}
      <FieldError>{errorMessage}</FieldError>
    </RACTextField>
  );
}
