/**
 * The identity providers' site-wide settings.
 *
 * The configlet's registry schema, from `@controlpanels/identity-providers`,
 * rendered by CMS UI's schema form as every Aurora control panel is. Saving
 * goes back to the providers; a refusal stays on the form, on its fields
 * when the backend named them.
 * @module routes/providers-settings
 */
import { data, redirect, useFetcher, useLoaderData } from 'react-router';
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  SubmitTarget,
} from 'react-router';
import { requireAuthCookie } from '@plone/react-router';
import { Container } from '@plone/quanta';
import {
  PROVIDERS_CONFIGLET,
  endpoints,
  providersPanelMessages as messages,
  useIdentityUI,
} from '@plone-collective/identity-core';

import AuroraIdentityUI from '../components/IdentityUI/AuroraIdentityUI';
import PanelHeader from '../components/ControlPanel/PanelHeader';
import SchemaForm from '../components/ControlPanel/SchemaForm';
import { adminCall, jsonOf, refusalOf, saveConfiglet } from '../lib/admin';
import type { Configlet, Refusal } from '../lib/admin';
import { CONTROLPANEL_PATH, PROVIDERS_SETTINGS_PATH } from '../lib/paths';

export async function loader({ request }: LoaderFunctionArgs) {
  const token = await requireAuthCookie(request);
  const answer = await adminCall(
    request,
    endpoints.controlpanel(PROVIDERS_CONFIGLET),
    { token },
    PROVIDERS_SETTINGS_PATH,
  );
  const settings = await jsonOf<Configlet>(answer);
  return {
    settings,
    // Why it could not be read: the backend's own words help the operator,
    // since the likely cause is a profile not reapplied.
    failure: settings ? null : (await refusalOf(answer)).message,
  };
}

export async function action({ request }: ActionFunctionArgs) {
  const token = await requireAuthCookie(request);
  const refusal = await saveConfiglet(
    request,
    token,
    endpoints.controlpanel(PROVIDERS_CONFIGLET),
    await request.json(),
    PROVIDERS_SETTINGS_PATH,
  );
  if (refusal) return data({ refusal }, { status: 400 });
  return redirect(`${CONTROLPANEL_PATH}?done=saved`);
}

/**
 * The page inside the add-on's translations.
 *
 * @returns The page.
 */
function Page() {
  const { t } = useIdentityUI();
  const { settings, failure } = useLoaderData<typeof loader>();
  const fetcher = useFetcher<{ refusal?: Refusal }>();
  const refusal = fetcher.state === 'idle' ? fetcher.data?.refusal : undefined;
  const back = { href: CONTROLPANEL_PATH, label: t(messages.backToList) };

  if (!settings) {
    return (
      <Container width="default" className="identity-panel">
        <PanelHeader title={t(messages.settings)} back={back} />
        <p className="identity-error" role="alert">
          {t(messages.settingsUnavailable)}
        </p>
        {failure ? (
          <pre className="identity-panel__detail">{failure}</pre>
        ) : null}
      </Container>
    );
  }
  return (
    <Container width="default" className="identity-panel">
      <SchemaForm
        formKey={PROVIDERS_CONFIGLET}
        schema={settings.schema}
        initialValues={settings.data}
        serverErrors={refusal?.fields}
        backHref={CONTROLPANEL_PATH}
        saveLabel={t(messages.save)}
        onSubmit={(values) =>
          fetcher.submit(values as SubmitTarget, {
            method: 'post',
            encType: 'application/json',
          })
        }
      >
        <PanelHeader title={t(messages.settings)} back={back} />
        {refusal && !refusal.fields ? (
          <p className="identity-error identity-panel__section" role="alert">
            <strong>{t(messages.error)}</strong> {refusal.message}
          </p>
        ) : null}
      </SchemaForm>
    </Container>
  );
}

export default function ProvidersSettings() {
  return (
    <AuroraIdentityUI>
      <Page />
    </AuroraIdentityUI>
  );
}
