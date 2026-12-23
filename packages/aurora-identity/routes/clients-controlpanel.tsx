/**
 * The OAuth clients control panel.
 *
 * The Volto add-on's `ClientsControlPanel`, on Aurora's CMS UI, at the same
 * one address: the registered clients, a client's form, the signing keys and
 * the server settings are views of one page, which `?view=` chooses. The
 * forms are built from the schemas the backend serves, the client form
 * composed by `identity-core` as Volto composes it.
 *
 * A secret exists once, in the answer that minted it, at registration or
 * rotation. The action hands it to this page, which shows it until the
 * operator says it is saved; it is never put in a URL.
 * @module routes/clients-controlpanel
 */
import { useEffect, useState } from 'react';
import {
  data,
  redirect,
  useFetcher,
  useLoaderData,
  useSearchParams,
} from 'react-router';
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  SubmitTarget,
} from 'react-router';
import { requireAuthCookie } from '@plone/react-router';
import { Container, Link } from '@plone/quanta';
import {
  CLIENTS_CONFIGLET,
  ConfirmDialog,
  clientFromFormData,
  clientSchema,
  clientsPanelMessages as messages,
  clientToFormData,
  endpoints,
  providersPanelMessages,
  useIdentityUI,
} from '@plone-collective/identity-core';
import type {
  JsonSchema,
  OAuthClient,
  ServerSettingsPanel,
  SigningKeyRing,
} from '@plone-collective/identity-core';

import AuroraIdentityUI from '../components/IdentityUI/AuroraIdentityUI';
import ClientsTable from '../components/ControlPanel/ClientsTable';
import PanelHeader from '../components/ControlPanel/PanelHeader';
import SchemaForm from '../components/ControlPanel/SchemaForm';
import SecretReveal from '../components/ControlPanel/SecretReveal';
import { richText } from '../components/ControlPanel/richText';
import { adminCall, jsonOf, refusalOf, saveConfiglet } from '../lib/admin';
import type { Configlet, Refusal } from '../lib/admin';
import { CLIENTS_CONTROLPANEL_PATH } from '../lib/paths';

/** The views of the page. */
export type ClientsView = 'list' | 'add' | 'edit' | 'keys' | 'settings';

const VIEWS: ClientsView[] = ['list', 'add', 'edit', 'keys', 'settings'];

/** What `@identity-clients` answers a listing with. */
interface ClientsListing {
  items: OAuthClient[];
  schema?: JsonSchema;
}

/** What the action asks for. */
export interface ActionRequest {
  intent:
    | 'create'
    | 'update'
    | 'delete'
    | 'rotate-secret'
    | 'rotate-key'
    | 'settings';
  /** The client the action is about. */
  client?: string;
  /** A form's values. */
  values?: Record<string, unknown>;
}

/** What the action answers with, when it does not send the browser on. */
export interface ActionResult {
  intent: string;
  /** A client whose secret was just minted. */
  minted?: OAuthClient;
  /** Whether the signing key was rotated. */
  rotated?: boolean;
  /** Why the backend refused. */
  refusal?: Refusal;
}

/**
 * A view of this page.
 *
 * @param view The view.
 * @param client The client, for the edit form.
 * @returns The path.
 */
export function clientsUrl(view: ClientsView, client?: string): string {
  const search = new URLSearchParams();
  if (view !== 'list') search.set('view', view);
  if (client) search.set('client', client);
  const query = search.toString();
  return query
    ? `${CLIENTS_CONTROLPANEL_PATH}?${query}`
    : CLIENTS_CONTROLPANEL_PATH;
}

export async function loader({ request }: LoaderFunctionArgs) {
  const token = await requireAuthCookie(request);
  const url = new URL(request.url);
  const here = `${url.pathname}${url.search}`;
  const call = (path: string) => adminCall(request, path, { token }, here);
  const [listing, keys, settings] = await Promise.all([
    call(endpoints.clients()).then(jsonOf<ClientsListing>),
    call(endpoints.keys()).then(jsonOf<SigningKeyRing>),
    call(endpoints.controlpanel(CLIENTS_CONFIGLET)).then(
      jsonOf<ServerSettingsPanel & Configlet>,
    ),
  ]);
  const view = url.searchParams.get('view') as ClientsView | null;
  const done = url.searchParams.get('done');
  return {
    clients: listing?.items ?? null,
    schema: listing?.schema ?? null,
    keys,
    settings,
    view: view && VIEWS.includes(view) ? view : ('list' as ClientsView),
    client: url.searchParams.get('client'),
    done: done === 'saved' || done === 'deleted' ? done : null,
  };
}

export async function action({ request }: ActionFunctionArgs) {
  const token = await requireAuthCookie(request);
  const {
    intent,
    client = '',
    values = {},
  } = (await request.json()) as ActionRequest;
  const here = CLIENTS_CONTROLPANEL_PATH;
  const call = (
    path: string,
    method: 'POST' | 'PATCH' | 'DELETE',
    body?: object,
  ) => adminCall(request, path, { token, method, body }, here);
  const refused = async (answer: Response | null) =>
    data({ intent, refusal: await refusalOf(answer) } satisfies ActionResult, {
      status: 400,
    });

  if (intent === 'create' || intent === 'rotate-secret') {
    const answer =
      intent === 'create'
        ? await call(
            endpoints.clients(),
            'POST',
            clientFromFormData(values, true),
          )
        : await call(endpoints.clientSecretRotation(client), 'POST');
    const minted = await jsonOf<OAuthClient>(answer);
    return minted
      ? ({ intent, minted } satisfies ActionResult)
      : refused(answer);
  }
  if (intent === 'update') {
    const answer = await call(
      endpoints.client(client),
      'PATCH',
      clientFromFormData(values, false),
    );
    return answer?.ok ? redirect(`${here}?done=saved`) : refused(answer);
  }
  if (intent === 'delete') {
    const answer = await call(endpoints.client(client), 'DELETE');
    return answer?.ok ? redirect(`${here}?done=deleted`) : refused(answer);
  }
  if (intent === 'rotate-key') {
    const answer = await call(endpoints.keyRotation(), 'POST');
    return answer?.ok
      ? ({ intent, rotated: true } satisfies ActionResult)
      : refused(answer);
  }
  if (intent === 'settings') {
    const refusal = await saveConfiglet(
      request,
      token,
      endpoints.controlpanel(CLIENTS_CONFIGLET),
      values,
      clientsUrl('settings'),
    );
    return refusal
      ? data({ intent, refusal } satisfies ActionResult, { status: 400 })
      : redirect(`${here}?done=saved`);
  }
  return data(
    { intent, refusal: { status: 400, message: '' } },
    { status: 400 },
  );
}

/**
 * The page inside the add-on's translations.
 *
 * @returns The page.
 */
function Page() {
  const { t } = useIdentityUI();
  const { clients, schema, keys, settings, view, client, done } =
    useLoaderData<typeof loader>();
  const [, setSearchParams] = useSearchParams();
  const fetcher = useFetcher<ActionResult>();
  const busy = fetcher.state !== 'idle';
  const result = busy ? undefined : fetcher.data;
  // Held here rather than read from the answer on every render: it must
  // outlive the listing that follows, and go only when the operator says.
  const [minted, setMinted] = useState<OAuthClient | null>(null);
  const [confirming, setConfirming] = useState<OAuthClient | null>(null);

  useEffect(() => {
    if (fetcher.state === 'idle' && fetcher.data?.minted?.secret) {
      setMinted(fetcher.data.minted);
      // A registration's form is done with; the secret shows on the list.
      setSearchParams({});
    }
  }, [fetcher.state, fetcher.data, setSearchParams]);

  const send = (request: ActionRequest) =>
    fetcher.submit(request as unknown as SubmitTarget, {
      method: 'post',
      encType: 'application/json',
    });
  const toList = { href: CLIENTS_CONTROLPANEL_PATH, label: t(messages.title) };
  const refusal = result?.refusal;
  const refusalNote =
    refusal && !refusal.fields ? (
      <p className="identity-error identity-panel__section" role="alert">
        <strong>{t(messages.error)}</strong>
        {refusal.message ? ` ${refusal.message}` : null}
      </p>
    ) : null;

  if (view === 'keys') {
    return (
      <Container
        width="default"
        className="identity-panel identity-panel__keys"
      >
        <PanelHeader title={t(messages.keys)} back={toList} />
        {refusalNote}
        {result?.rotated ? (
          <p className="identity-note identity-panel__section" role="status">
            {t(messages.rotated)}
          </p>
        ) : null}
        {keys ? (
          <>
            <p>
              {richText(
                t,
                messages.ring,
                {
                  total: keys.items_total,
                  size: keys.ring_size,
                  algorithm: keys.algorithm,
                },
                'jwks',
                <a href={keys.jwks_uri}>{keys.jwks_uri}</a>,
              )}
            </p>
            <ul>
              {keys.items.map((key) => (
                <li key={key.kid} data-kid={key.kid}>
                  <code>{key.kid}</code>
                  {key.active ? (
                    <strong> — {t(messages.signing)}</strong>
                  ) : (
                    ` — ${t(messages.verifyingOnly)}`
                  )}
                </li>
              ))}
            </ul>
            <button
              type="button"
              className="identity-button"
              disabled={busy}
              onClick={() => send({ intent: 'rotate-key' })}
            >
              {t(messages.rotateKey)}
            </button>
            <p className="identity-note">
              {t(messages.ringWarning, { size: keys.ring_size })}
            </p>
          </>
        ) : (
          // The loader has finished: no ring means it could not be read.
          <p className="identity-error" role="alert">
            {t(messages.error)}
          </p>
        )}
      </Container>
    );
  }

  if (view === 'settings') {
    return (
      <Container width="default" className="identity-panel">
        {settings ? (
          <SchemaForm
            formKey={CLIENTS_CONFIGLET}
            schema={settings.schema}
            initialValues={settings.data}
            serverErrors={refusal?.fields}
            backHref={CLIENTS_CONTROLPANEL_PATH}
            saveLabel={t(providersPanelMessages.save)}
            onSubmit={(values) => send({ intent: 'settings', values })}
          >
            <PanelHeader title={t(messages.settings)} back={toList} />
            {refusalNote}
          </SchemaForm>
        ) : (
          <>
            <PanelHeader title={t(messages.settings)} back={toList} />
            <p className="identity-error" role="alert">
              {t(messages.settingsUnavailable)}
            </p>
          </>
        )}
      </Container>
    );
  }

  if (view === 'add' || view === 'edit') {
    const adding = view === 'add';
    const current = adding
      ? undefined
      : clients?.find((item) => item.client_id === client);
    const title = adding
      ? t(messages.add)
      : current?.title || current?.client_id || client || '';
    if (!adding && !current) {
      return (
        <Container width="default" className="identity-panel">
          <PanelHeader title={title} back={toList} />
          <p className="identity-error" role="alert">
            {t(messages.unknownClient, { id: client ?? '' })}
          </p>
        </Container>
      );
    }
    return (
      <Container width="default" className="identity-panel">
        <SchemaForm
          // An add form and an edit form ask for different fields.
          formKey={adding ? 'add' : `edit-${client}`}
          schema={clientSchema(schema ?? undefined, adding, t)}
          initialValues={clientToFormData(current)}
          serverErrors={refusal?.fields}
          backHref={CLIENTS_CONTROLPANEL_PATH}
          saveLabel={t(providersPanelMessages.save)}
          onSubmit={(values) =>
            send({
              intent: adding ? 'create' : 'update',
              client: current?.client_id,
              values,
            })
          }
        >
          <PanelHeader title={title} back={toList} />
          {refusalNote}
        </SchemaForm>
      </Container>
    );
  }

  return (
    <Container width="default" className="identity-panel">
      <PanelHeader
        title={t(messages.title)}
        actions={
          <>
            <Link href={clientsUrl('settings')} className="identity-button">
              {t(messages.settings)}
            </Link>
            <Link href={clientsUrl('keys')} className="identity-button">
              {t(messages.keys)}
            </Link>
            <Link href={clientsUrl('add')} className="identity-button">
              {t(messages.add)}
            </Link>
          </>
        }
      />
      {settings && !settings.data?.server_issuer ? (
        <p className="identity-error identity-panel__section" role="alert">
          <strong>{t(messages.noIssuer)}</strong>
        </p>
      ) : null}
      {minted ? (
        <SecretReveal client={minted} onDismiss={() => setMinted(null)} />
      ) : null}
      {refusalNote}
      {!result && done ? (
        <p className="identity-note identity-panel__section" role="status">
          {t(done === 'deleted' ? messages.deleted : messages.saved)}
        </p>
      ) : null}
      {clients === null ? (
        <p className="identity-error" role="alert">
          {t(providersPanelMessages.error)}
        </p>
      ) : clients.length ? (
        <ClientsTable
          clients={clients}
          isDisabled={busy}
          editHref={(clientId) => clientsUrl('edit', clientId)}
          onRotateSecret={(clientId) =>
            send({ intent: 'rotate-secret', client: clientId })
          }
          onDelete={setConfirming}
        />
      ) : (
        <p className="identity-note">{t(messages.noClients)}</p>
      )}
      <ConfirmDialog
        isOpen={confirming !== null}
        title={confirming?.client_id ?? ''}
        message={t(messages.confirmDelete)}
        confirmLabel={t(messages.unregister)}
        onCancel={() => setConfirming(null)}
        onConfirm={() => {
          if (confirming)
            send({ intent: 'delete', client: confirming.client_id });
          setConfirming(null);
        }}
      />
    </Container>
  );
}

export default function ClientsControlPanel() {
  return (
    <AuroraIdentityUI>
      <Page />
    </AuroraIdentityUI>
  );
}
