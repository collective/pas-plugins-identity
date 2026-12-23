/**
 * Change who is in a group: `@@manage-members/<group path>`.
 *
 * The Volto add-on's `ManageMembers`, on Aurora's CMS UI, in front of the
 * group's path the way CMS UI puts `@@sharing` in front of an item's: the
 * group is the content Aurora loaded for that path. The loader reads a page
 * of the group's direct members from `@group-members/<id>?direct=1`, which
 * also says whether the caller may change them; the action searches for
 * people and groups to add, adds them, and removes members, with the
 * requests `identity-core`'s `helpers/members` describes.
 *
 * Who may: whoever plone.restapi lets change a group's members. The listing
 * says so, as `can_manage`, so the page refuses before anybody tries.
 * @module routes/manage-members
 */
import { useCallback, useEffect, useState } from 'react';
import { useFetcher, useLoaderData } from 'react-router';
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  RouterContextProvider,
} from 'react-router';
import { requireAuthCookie } from '@plone/react-router';
import { ploneContentContext } from '@plone/react-router/context';
import { Container } from '@plone/quanta';
import {
  CANDIDATE_LIMIT,
  endpoints,
  manageMembersMessages as messages,
  memberPageOf,
  memberQueryOf,
  memberRemoval,
  MEMBERS_PAGE_SIZE,
  membersAddition,
  toCandidates,
  useIdentityUI,
} from '@plone-collective/identity-core';
import type {
  Candidate,
  GroupListing,
  GroupMember,
  GroupMembers,
  Listing,
  UserListing,
} from '@plone-collective/identity-core';

import AuroraIdentityUI from '../components/IdentityUI/AuroraIdentityUI';
import ManageMembersPanel from '../components/ManageMembers/ManageMembersPanel';
import PanelHeader from '../components/ControlPanel/PanelHeader';
import { adminCall, jsonOf, refusalOf } from '../lib/admin';
import type { Refusal } from '../lib/admin';

/** The group, as the page needs it. */
interface Group {
  id: string;
  title: string;
  /** The group's own page. */
  url: string;
}

/** What the action answers with. */
export interface ActionResult {
  intent: string;
  /** What a search was for, and what it found. */
  query?: string;
  candidates?: Candidate[];
  /** Why the backend refused a change. */
  refusal?: Refusal;
}

/**
 * The group the page is about: the content Aurora loaded for its path.
 *
 * @param context The router context.
 * @returns The group.
 */
function groupOf(context: RouterContextProvider): Group {
  const content = context.get(ploneContentContext) as unknown as {
    '@id'?: string;
    id?: string;
    title?: string;
  };
  const id = content?.id ?? '';
  return { id, title: content?.title || id, url: content?.['@id'] ?? '/' };
}

/**
 * Where to come back to after signing in again: this page.
 *
 * @param request The request.
 * @returns Its path and query.
 */
function here(request: Request): string {
  const url = new URL(request.url);
  return `${url.pathname}${url.search}`;
}

export async function loader({
  request,
  context,
}: LoaderFunctionArgs<RouterContextProvider>) {
  const token = await requireAuthCookie(request);
  const group = groupOf(context);
  const search = new URL(request.url).search;
  const query = memberQueryOf(search);
  const page = memberPageOf(search);
  const answer = await adminCall(
    request,
    endpoints.groupMembers(group.id, {
      query,
      page,
      pageSize: MEMBERS_PAGE_SIZE,
      direct: true,
    }),
    { token },
    here(request),
  );
  const result = await jsonOf<GroupMembers>(answer);
  return {
    group,
    query,
    result,
    // A listing that could not be read is a refusal, as it is in Volto: the
    // backend answers 401 or 403 to somebody it will not show the members.
    refused: !result || !result.can_manage,
  };
}

export async function action({
  request,
  context,
}: ActionFunctionArgs<RouterContextProvider>): Promise<ActionResult> {
  const token = await requireAuthCookie(request);
  const group = groupOf(context);
  const form = await request.formData();
  const intent = String(form.get('intent') ?? '');
  const call = (path: string, method?: 'PATCH', body?: object) =>
    adminCall(request, path, { token, method, body }, here(request));

  if (intent === 'search') {
    const query = String(form.get('query') ?? '').trim();
    if (!query) return { intent, query, candidates: [] };
    // `search` rather than `query` for people: plone.restapi matches `query`
    // against the userid alone, and `search` against the name and email too.
    const [users, groups] = await Promise.all([
      call(
        `/@users?search=${encodeURIComponent(query)}&limit=${CANDIDATE_LIMIT}`,
      ).then(jsonOf<Listing<UserListing>>),
      call(`/@groups?query=${encodeURIComponent(query)}`).then(
        jsonOf<Listing<GroupListing>>,
      ),
    ]);
    return { intent, query, candidates: toCandidates(users, groups) };
  }

  if (intent === 'add' || intent === 'remove') {
    let picked: unknown;
    try {
      picked = JSON.parse(String(form.get('members') ?? 'null'));
    } catch {
      picked = null;
    }
    if (!picked || typeof picked !== 'object') {
      return { intent, refusal: { status: 400, message: '' } };
    }
    let answer: Response | null;
    if (intent === 'add') {
      answer = await call(
        `/@groups/${encodeURIComponent(group.id)}`,
        'PATCH',
        membersAddition(picked as Candidate[]),
      );
    } else {
      const removal = memberRemoval(picked as GroupMember, group.id);
      answer =
        removal.kind === 'group'
          ? await call(
              new URL(removal.url, request.url).pathname,
              'PATCH',
              removal.body,
            )
          : await call(
              `/@groups/${encodeURIComponent(group.id)}`,
              'PATCH',
              removal.body,
            );
    }
    return answer?.ok
      ? { intent }
      : { intent, refusal: await refusalOf(answer) };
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
  const { group, query, result, refused } = useLoaderData<typeof loader>();
  const search = useFetcher<ActionResult>();
  const change = useFetcher<ActionResult>();
  const [candidateQuery, setCandidateQuery] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const busy = change.state !== 'idle';
  const changing = busy ? change.formData?.get('intent') : null;
  const removing =
    changing === 'remove'
      ? (JSON.parse(String(change.formData?.get('members'))) as GroupMember).id
      : null;

  const onCandidateQuery = useCallback(
    (next: string) => {
      setCandidateQuery(next);
      if (next) {
        search.submit({ intent: 'search', query: next }, { method: 'post' });
      }
    },
    // The fetcher's `submit` is stable; the fetcher object is not.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [search.submit],
  );

  // What a change did, once it is done: the page has been read again by
  // then, since an action revalidates the loader.
  useEffect(() => {
    if (change.state !== 'idle' || !change.data) return;
    const { intent, refusal } = change.data;
    if (refusal) {
      setStatus(`${t(messages.error)}: ${refusal.message}`.trim());
    } else {
      setStatus(t(intent === 'add' ? messages.added : messages.removed));
    }
  }, [change.state, change.data, t]);

  const found =
    search.data?.query === candidateQuery ? search.data.candidates : [];

  return (
    <Container width="default" className="identity-panel">
      <PanelHeader
        title={t(messages.title, { group: group.title })}
        back={{ href: group.url, label: t(messages.back) }}
      />
      {status ? (
        <p
          className={change.data?.refusal ? 'identity-error' : 'identity-note'}
          role="status"
        >
          {status}
        </p>
      ) : null}
      <ManageMembersPanel
        groupId={group.id}
        result={result}
        refused={refused}
        query={query}
        candidateQuery={candidateQuery}
        onCandidateQuery={onCandidateQuery}
        candidates={candidateQuery ? (found ?? []) : []}
        searching={search.state !== 'idle'}
        busy={busy}
        onAdd={(selected) => {
          if (!selected.length) return;
          change.submit(
            { intent: 'add', members: JSON.stringify(selected) },
            { method: 'post' },
          );
        }}
        removing={removing}
        onRemove={(member) =>
          change.submit(
            { intent: 'remove', members: JSON.stringify(member) },
            { method: 'post' },
          )
        }
      />
    </Container>
  );
}

export default function ManageMembers() {
  return (
    <AuroraIdentityUI>
      <Page />
    </AuroraIdentityUI>
  );
}
