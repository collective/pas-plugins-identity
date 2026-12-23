/**
 * The form that adds a provider, and the one that edits one.
 *
 * Both are composed by `identity-core` from the two schemas the backend
 * serves, the provider's and its driver's, as the Volto add-on composes them.
 * While adding, the driver chosen decides the rest of the form: choosing one
 * rebuilds it, seeded with that driver's default mappings, and keeps what was
 * typed into the provider's own fields. The id follows the driver's title
 * until somebody types one.
 *
 * Registered twice, at `PROVIDER_ADD_PATH` and at `PROVIDER_EDIT_PATH`: the
 * `providerId` parameter is what tells the two apart.
 * @module routes/provider-form
 */
import { useRef, useState } from 'react';
import { data, redirect, useFetcher, useLoaderData } from 'react-router';
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  SubmitTarget,
} from 'react-router';
import { requireAuthCookie } from '@plone/react-router';
import { Container, Link } from '@plone/quanta';
import {
  endpoints,
  providerAddValues,
  providerFromFormData,
  providerSchema,
  providersPanelMessages as messages,
  providerToFormData,
  suggestedProviderId,
  useIdentityUI,
} from '@plone-collective/identity-core';
import type {
  ConfiguredProvider,
  Driver,
  JsonSchema,
} from '@plone-collective/identity-core';

import AuroraIdentityUI from '../components/IdentityUI/AuroraIdentityUI';
import PanelHeader from '../components/ControlPanel/PanelHeader';
import SchemaForm from '../components/ControlPanel/SchemaForm';
import { adminCall, jsonOf, refusalOf } from '../lib/admin';
import type { Refusal } from '../lib/admin';
import {
  CONTROLPANEL_PATH,
  PROVIDER_ADD_PATH,
  providerEditUrl,
} from '../lib/paths';
import { flattenConfig, nestConfig } from '../lib/providerForm';

/** What `@identity-providers` answers a listing with. */
interface ProvidersListing {
  items: ConfiguredProvider[];
  schema?: JsonSchema;
}

export async function loader({ request, params }: LoaderFunctionArgs) {
  const token = await requireAuthCookie(request);
  const editing = params.providerId ?? null;
  const here = editing ? providerEditUrl(editing) : PROVIDER_ADD_PATH;
  const call = (path: string) => adminCall(request, path, { token }, here);
  const [listing, drivers] = await Promise.all([
    call(endpoints.providers()).then(jsonOf<ProvidersListing>),
    call(endpoints.drivers()).then(jsonOf<{ items: Driver[] }>),
  ]);
  return {
    editing,
    // Null when the providers could not be read: the form cannot open.
    served: listing ? (listing.schema ?? {}) : null,
    drivers: drivers?.items ?? [],
    provider: editing
      ? (listing?.items.find((item) => item.id === editing) ?? null)
      : null,
  };
}

export async function action({ request, params }: ActionFunctionArgs) {
  const token = await requireAuthCookie(request);
  const editing = params.providerId;
  const payload = providerFromFormData(flattenConfig(await request.json()));
  // The id is the record prefix, and not a field an edit can change.
  const changes = Object.fromEntries(
    Object.entries(payload).filter(([key]) => key !== 'id'),
  );
  const answer = editing
    ? await adminCall(
        request,
        endpoints.provider(editing),
        { token, method: 'PATCH', body: changes },
        providerEditUrl(editing),
      )
    : await adminCall(
        request,
        endpoints.providers(),
        { token, method: 'POST', body: payload },
        PROVIDER_ADD_PATH,
      );
  if (!answer?.ok) {
    return data({ refusal: await refusalOf(answer) }, { status: 400 });
  }
  return redirect(`${CONTROLPANEL_PATH}?done=saved`);
}

/**
 * The page inside the add-on's translations.
 *
 * @returns The page.
 */
function Page() {
  const { t } = useIdentityUI();
  const { editing, served, drivers, provider } = useLoaderData<typeof loader>();
  const fetcher = useFetcher<{ refusal?: Refusal }>();
  const refusal = fetcher.state === 'idle' ? fetcher.data?.refusal : undefined;
  const adding = editing === null;
  const [driverId, setDriverId] = useState<string | undefined>(undefined);
  const [idTouched, setIdTouched] = useState(false);
  // What the add form holds, carried into the form a driver change rebuilds.
  const draft = useRef<Record<string, unknown>>({});
  const back = { href: CONTROLPANEL_PATH, label: t(messages.backToList) };
  const title = adding ? t(messages.add) : provider?.title || editing || '';

  if (served === null || (!adding && !provider)) {
    return (
      <Container width="default" className="identity-panel">
        <PanelHeader title={title} back={back} />
        <p className="identity-error" role="alert">
          {served === null
            ? t(messages.providersUnavailable)
            : t(messages.unknownProvider, { id: editing ?? '' })}
        </p>
        <Link href={CONTROLPANEL_PATH}>{t(messages.backToList)}</Link>
      </Container>
    );
  }

  const schema = providerSchema(
    served,
    drivers,
    adding ? driverId : provider?.driver,
    adding,
    t,
  );
  const initialValues = nestConfig(
    adding
      ? providerAddValues(drivers, driverId, draft.current, idTouched)
      : providerToFormData(provider ?? undefined),
  );

  return (
    <Container width="default" className="identity-panel">
      <SchemaForm
        // A driver change rebuilds the form: its schema is the driver's.
        formKey={adding ? `add-${driverId ?? 'none'}` : (editing ?? '')}
        schema={schema}
        initialValues={initialValues}
        serverErrors={refusal?.fields}
        backHref={CONTROLPANEL_PATH}
        saveLabel={t(messages.save)}
        onValuesChange={(values) => {
          if (!adding) return;
          const flat = flattenConfig(values);
          draft.current = flat;
          if (flat.driver !== driverId) {
            setDriverId(flat.driver as string | undefined);
          }
          if (
            !idTouched &&
            flat.id !== suggestedProviderId(drivers, driverId)
          ) {
            setIdTouched(true);
          }
        }}
        onSubmit={(values) =>
          fetcher.submit(values as SubmitTarget, {
            method: 'post',
            encType: 'application/json',
          })
        }
      >
        <PanelHeader title={title} back={back} />
        {refusal && !refusal.fields ? (
          <p className="identity-error identity-panel__section" role="alert">
            <strong>{t(messages.error)}</strong> {refusal.message}
          </p>
        ) : null}
      </SchemaForm>
    </Container>
  );
}

export default function ProviderForm() {
  return (
    <AuroraIdentityUI>
      <Page />
    </AuroraIdentityUI>
  );
}
