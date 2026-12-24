/**
 * A control panel form, built the way CMS UI builds its own.
 *
 * The schema is the backend's, composed by `identity-core` where a form
 * merges two of them; nothing here describes a field. The fields are CMS
 * UI's `SchemaFieldsets`, so each one gets the widget its schema names,
 * resolved as every other Aurora form resolves it, and validated with CMS
 * UI's schema validators. Save and back sit in the toolbar, as in CMS UI's
 * control panels.
 * @module components/ControlPanel/SchemaForm
 */
import { useCallback, useEffect, useMemo } from 'react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { FormProvider, useFormStore } from '@plone/helpers';
import { Plug } from '@plone/layout/components/Pluggable';
import ToolbarBackButton from '@plone/layout/components/Toolbar/ToolbarBackButton/ToolbarBackButton';
import SchemaFieldsets from '@plone/cmsui/components/Form/SchemaFieldsets';
import type { FieldsetsSchema } from '@plone/cmsui/components/Form/SchemaFieldsets';
import {
  buildSchemaValidators,
  firstInvalidField,
  focusField,
} from '@plone/cmsui/components/Form/validation';
import { WidgetContextProvider } from '@plone/cmsui/components/Form/WidgetContext';
import CheckboxSVG from '@plone/icons/svg/checkbox.svg?react';

type Values = Record<string, unknown>;

export interface SchemaFormProps {
  /** The form's identity: a new key starts a fresh form. */
  formKey: string;
  /** The schema the fields are rendered from. */
  schema: FieldsetsSchema;
  /** The values the form starts from. */
  initialValues: Values;
  /** Called with the values once they pass the schema's validators. */
  onSubmit: (values: Values) => void;
  /** Called with every change, as the add form needs to follow its driver. */
  onValuesChange?: (values: Values) => void;
  /** The backend's errors by field, from the last submit. */
  serverErrors?: Record<string, string[]>;
  /** Where the toolbar's back button goes. */
  backHref: string;
  /** The save button's accessible label. */
  saveLabel: string;
  /** Shown above the fields: the page's heading, a refusal. */
  children?: ReactNode;
}

/**
 * The form.
 *
 * @param props The schema, values and handlers.
 * @returns The form, with its toolbar buttons.
 */
export default function SchemaForm({
  formKey,
  schema,
  initialValues,
  onSubmit,
  onValuesChange,
  serverErrors,
  backHref,
  saveLabel,
  children,
}: SchemaFormProps) {
  const { t } = useTranslation();
  const validators = useMemo(
    () => buildSchemaValidators<Values>(schema, { t }),
    [schema, t],
  );
  const form = useFormStore<Values>({
    key: formKey,
    initialValues,
    validators,
    onSubmit,
    onValuesChange,
  });

  const showErrors = useCallback(
    (errors: Record<string, unknown>) => {
      const field = firstInvalidField(schema, errors);
      if (field) focusField(field);
    },
    [schema],
  );

  useEffect(() => {
    if (!serverErrors) return;
    form.setServerErrors(serverErrors);
    showErrors(serverErrors);
  }, [serverErrors, form, showErrors]);

  return (
    <FormProvider form={form}>
      <WidgetContextProvider mode="settings" path="/">
        {children}
        <form
          onSubmit={(event) => {
            event.preventDefault();
          }}
        >
          <SchemaFieldsets schema={schema} layout="sections" />
          <Plug pluggable="toolbar-top" id="identity-save-button">
            {/* A native button: react-aria's onPress does not fire inside
                the toolbar's shadow root. */}
            <button
              aria-label={saveLabel}
              type="submit"
              className="primary"
              onClick={async (event) => {
                event.preventDefault();
                const result = await form.submit();
                if (!result.ok) showErrors(result.errors);
              }}
            >
              <CheckboxSVG />
            </button>
          </Plug>
        </form>
        <Plug pluggable="toolbar-top" id="identity-back-button">
          <ToolbarBackButton href={backHref} />
        </Plug>
      </WidgetContextProvider>
    </FormProvider>
  );
}
