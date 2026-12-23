/**
 * The identity providers control panel: the providers, in login order.
 *
 * The Volto add-on's `ProvidersControlPanel` list view, on Aurora's CMS UI.
 * The loader reads what that page reads: the providers with whether they may
 * be exported, the drivers, and the site-wide settings, for the warning that
 * no callback URL is set. The action does what its table does: reorder,
 * delete, test a connection, export. The settings, add and edit forms are
 * routes of their own.
 * @module routes/providers-controlpanel
 */
import { useEffect, useState } from 'react';
import { useFetcher, useLoaderData } from 'react-router';
import type { ActionFunctionArgs, LoaderFunctionArgs } from 'react-router';
import { requireAuthCookie } from '@plone/react-router';
import { Container, Link } from '@plone/quanta';
import {
  ConfirmDialog,
  PROVIDERS_CONFIGLET,
  downloadText,
  endpoints,
  inOrder,
  providersPanelMessages as messages,
  useIdentityUI,
} from '@plone-collective/identity-core';
import type {
  ConfiguredProvider,
  ConnectionCheck,
  Driver,
  ProviderExport,
} from '@plone-collective/identity-core';

import AuroraIdentityUI from '../components/IdentityUI/AuroraIdentityUI';
import PanelHeader from '../components/ControlPanel/PanelHeader';
import ProvidersTable from '../components/ControlPanel/ProvidersTable';
import { adminCall, jsonOf, refusalOf } from '../lib/admin';
import type { Refusal } from '../lib/admin';
import {
  CONTROLPANEL_PATH,
  PROVIDER_ADD_PATH,
  PROVIDERS_SETTINGS_PATH,
} from '../lib/paths';

/** What `@identity-providers` answers a listing with. */
interface ProvidersListing {
  items: ConfiguredProvider[];
  can_export?: boolean;
}

/** What a form route says it did, when it sends the browser back here. */
export type Done = 'saved' | 'deleted';

/** What the action answers with. */
export interface ActionResult {
  intent: string;
  /** The provider the action was about. */
  provider?: string;
  /** A connection test's outcome. */
  check?: ConnectionCheck;
  /** An export, for the browser to save. */
  exported?: ProviderExport;
  /** Whether a delete went through. */
  deleted?: boolean;
  /** Why the backend refused. */
  refusal?: Refusal;
}

export async function loader({ request }: LoaderFunctionArgs) {
  const token = await requireAuthCookie(request);
  const call = (path: string) =>
    adminCall(request, path, { token }, CONTROLPANEL_PATH);
  const [providers, drivers, settings] = await Promise.all([
    call(endpoints.providers()).then(jsonOf<ProvidersListing>),
    call(endpoints.drivers()).then(jsonOf<{ items: Driver[] }>),
    call(endpoints.controlpanel(PROVIDERS_CONFIGLET)).then(
      jsonOf<{ data?: { callback_url?: string } }>,
    ),
  ]);
  const done = new URL(request.url).searchParams.get('done');
  return {
    providers: providers?.items ?? null,
    canExport: Boolean(providers?.can_export),
    hasDrivers: Boolean(drivers?.items?.length),
    // Only when the settings were read: a failed read is not a missing URL.
    noCallback: Boolean(settings?.data) && !settings?.data?.callback_url,
    done: done === 'saved' || done === 'deleted' ? (done as Done) : null,
  };
}

export async function action({
  request,
}: ActionFunctionArgs): Promise<ActionResult> {
  const token = await requireAuthCookie(request);
  const form = await request.formData();
  const intent = String(form.get('intent') ?? '');
  const provider = String(form.get('provider') ?? '');
  const call = (
    path: string,
    method?: 'POST' | 'PATCH' | 'DELETE',
    body?: object,
  ) => adminCall(request, path, { token, method, body }, CONTROLPANEL_PATH);

  if (intent === 'reorder') {
    let order: string[];
    try {
      order = JSON.parse(String(form.get('order') ?? '[]'));
    } catch {
      return { intent, refusal: { status: 400, message: '' } };
    }
    const answer = await call(endpoints.providers(), 'PATCH', { order });
    return answer?.ok
      ? { intent }
      : { intent, refusal: await refusalOf(answer) };
  }
  if (intent === 'delete') {
    const answer = await call(endpoints.provider(provider), 'DELETE');
    return answer?.ok
      ? { intent, provider, deleted: true }
      : { intent, provider, refusal: await refusalOf(answer) };
  }
  if (intent === 'test') {
    const answer = await call(endpoints.providerTest(provider), 'POST');
    const check = await jsonOf<ConnectionCheck>(answer);
    return check
      ? { intent, provider, check }
      : { intent, provider, refusal: await refusalOf(answer) };
  }
  if (intent === 'export') {
    const answer = await call(endpoints.providersExport(provider || undefined));
    const exported = await jsonOf<ProviderExport>(answer);
    return exported
      ? { intent, provider, exported }
      : { intent, provider, refusal: await refusalOf(answer) };
  }
  return { intent, refusal: { status: 400, message: '' } };
}

/**
 * The page inside the add-on's translations.
 *
 * @returns The page.
 */
function Page() {
  const { t } = useIdentityUI();
  const { providers, canExport, hasDrivers, noCallback, done } =
    useLoaderData<typeof loader>();
  const fetcher = useFetcher<ActionResult>();
  const [confirming, setConfirming] = useState<ConfiguredProvider | null>(null);
  const busy = fetcher.state !== 'idle';
  const result = busy ? undefined : fetcher.data;

  // An export is saved as a file once it arrives, as the Volto add-on does.
  useEffect(() => {
    if (fetcher.state === 'idle' && fetcher.data?.exported) {
      downloadText(fetcher.data.exported.filename, fetcher.data.exported.xml);
    }
  }, [fetcher.state, fetcher.data]);

  const items = providers ?? [];
  // The order being saved shows at once, and the next listing replaces it.
  const pending =
    busy && fetcher.formData?.get('intent') === 'reorder'
      ? (JSON.parse(String(fetcher.formData.get('order'))) as string[])
      : null;
  const offerExport = canExport && items.length > 0;
  const submit = (fields: Record<string, string>) =>
    fetcher.submit(fields, { method: 'post' });

  return (
    <Container width="default" className="identity-panel">
      <PanelHeader
        title={t(messages.title)}
        actions={
          <>
            <Link href={PROVIDERS_SETTINGS_PATH} className="identity-button">
              {t(messages.settings)}
            </Link>
            {hasDrivers ? (
              <Link href={PROVIDER_ADD_PATH} className="identity-button">
                {t(messages.add)}
              </Link>
            ) : null}
            {offerExport ? (
              <button
                type="button"
                className="identity-button"
                disabled={busy}
                onClick={() => submit({ intent: 'export' })}
              >
                {t(messages.exportAll)}
              </button>
            ) : null}
          </>
        }
      />
      {noCallback ? (
        <p className="identity-error identity-panel__section" role="alert">
          <strong>{t(messages.noCallback)}</strong>
        </p>
      ) : null}
      {offerExport ? (
        <p className="identity-note identity-panel__section" role="note">
          {t(messages.exportWarning)}
        </p>
      ) : null}
      <ActionOutcome result={result} done={done} />
      {providers === null ? (
        <p className="identity-error" role="alert">
          {t(messages.providersUnavailable)}
        </p>
      ) : items.length ? (
        <ProvidersTable
          providers={pending ? inOrder(items, pending) : items}
          isDisabled={busy}
          onReorder={(order) =>
            submit({ intent: 'reorder', order: JSON.stringify(order) })
          }
          onTest={(provider) =>
            submit({ intent: 'test', provider: provider.id })
          }
          onDelete={setConfirming}
          onExport={
            offerExport
              ? (provider) =>
                  submit({ intent: 'export', provider: provider.id })
              : undefined
          }
        />
      ) : (
        <p className="identity-note">
          {t(hasDrivers ? messages.empty : messages.noDrivers)}
        </p>
      )}
      <ConfirmDialog
        isOpen={confirming !== null}
        title={confirming?.title || confirming?.id || ''}
        message={t(messages.confirmDelete)}
        confirmLabel={t(messages.delete)}
        onCancel={() => setConfirming(null)}
        onConfirm={() => {
          if (confirming) submit({ intent: 'delete', provider: confirming.id });
          setConfirming(null);
        }}
      />
    </Container>
  );
}

/**
 * What came of the last action, or of the form that sent the browser here.
 *
 * @param props The action's answer, and what a form route reported.
 * @returns A status or an alert, or nothing.
 */
function ActionOutcome({
  result,
  done,
}: {
  result?: ActionResult;
  done: Done | null;
}) {
  const { t } = useIdentityUI();
  if (!result) {
    return done ? (
      <p className="identity-note identity-panel__section" role="status">
        {t(done === 'deleted' ? messages.deleted : messages.saved)}
      </p>
    ) : null;
  }
  if (result.check) {
    return result.check.ok ? (
      <p className="identity-note identity-panel__section" role="status">
        <strong>{t(messages.test)}: </strong>
        {t(result.check.has_jwks ? messages.reached : messages.reachedNoJwks, {
          endpoint: result.check.token_endpoint ?? '',
        })}
      </p>
    ) : (
      <p className="identity-error identity-panel__section" role="alert">
        <strong>{t(messages.test)}: </strong>
        {result.check.error}
      </p>
    );
  }
  if (result.deleted) {
    return (
      <p className="identity-note identity-panel__section" role="status">
        {t(messages.deleted)}
      </p>
    );
  }
  if (result.refusal) {
    return (
      <p className="identity-error identity-panel__section" role="alert">
        <strong>
          {t(
            result.intent === 'reorder'
              ? messages.reorderFailed
              : messages.error,
          )}
        </strong>
        {result.refusal.message ? ` ${result.refusal.message}` : null}
      </p>
    );
  }
  return null;
}

export default function ProvidersControlPanel() {
  return (
    <AuroraIdentityUI>
      <Page />
    </AuroraIdentityUI>
  );
}
