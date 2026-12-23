/**
 * What a group looks like when somebody opens it.
 *
 * The Volto add-on's view, on `identity-core`'s parts: how many people are
 * in the group, directly and in all, the groups nested inside it and those
 * it is nested inside, and a page of its members with a search to narrow
 * them. The page comes from the root loader (`lib/signIn`), which reads
 * `@group-members/<id>` for the query and the page the URL holds.
 *
 * The search is a form and the pages are links, as on Aurora's own search
 * page: each is a URL, so the page works before the browser has run any
 * script, and a search or a page can be linked to.
 *
 * Reading a group's membership needs `Manage users` or membership of the
 * group itself, so a visitor who can see the group without being in it
 * gets the title and description and a note -- a page, not an error.
 * @module views/GroupView
 */
import { useId } from 'react';
import type { ReactNode } from 'react';
import { Form, useLocation, useRouteLoaderData } from 'react-router';
import config from '@plone/registry';
import {
  GroupLinks,
  groupViewMessages as messages,
  manageMembersMessages,
  MemberRow,
  MEMBERS_PAGE_SIZE,
  MembersCount,
  PAGE_PARAMETER,
  QUERY_PARAMETER,
  useIdentityUI,
} from '@plone-collective/identity-core';

import AuroraIdentityUI from '../components/IdentityUI/AuroraIdentityUI';
import { GROUP_MEMBERS_KEY } from '../lib/signIn';
import type { GroupMembersData } from '../lib/signIn';
import { manageMembersUrl } from '../lib/paths';

import './views.css';

/** The root loader's data, as far as this view reads it. */
interface RootData {
  content: { '@id': string; id: string; title?: string; description?: string };
  [GROUP_MEMBERS_KEY]?: GroupMembersData;
}

/**
 * The search box: a form that reloads the page with the query in its URL.
 *
 * @param props What was searched for.
 * @returns The form.
 */
function MemberSearch({ query }: { query: string }) {
  const { t } = useIdentityUI();
  const id = useId();
  const Button = config.getComponent('Button').component!;
  return (
    <Form method="get" role="search" className="identity-member-search">
      <label htmlFor={id}>{t(manageMembersMessages.search)}</label>
      <div className="identity-member-search__field">
        <input
          // Reset the field when the query changes through navigation.
          key={query}
          id={id}
          type="search"
          name={QUERY_PARAMETER}
          defaultValue={query}
          placeholder={t(manageMembersMessages.searchPlaceholder)}
        />
        <Button type="submit">{t(manageMembersMessages.search)}</Button>
      </div>
    </Form>
  );
}

/**
 * Links to the other pages of members, keeping the query.
 *
 * @param props How many matched, and which page this is.
 * @returns The pagination, or nothing for a single page.
 */
function MembersPagination({ total, page }: { total: number; page: number }) {
  const { t } = useIdentityUI();
  const { pathname, search } = useLocation();
  const Pagination = config.getComponent('Pagination').component!;
  const pages = Math.ceil(total / MEMBERS_PAGE_SIZE);
  if (pages <= 1) return null;
  const pageHref = (index: number) => {
    const next = new URLSearchParams(search);
    if (index > 0) next.set(PAGE_PARAMETER, String(index + 1));
    else next.delete(PAGE_PARAMETER);
    const query = next.toString();
    return query ? `${pathname}?${query}` : pathname;
  };
  return (
    <Pagination
      className="identity-members-pagination"
      totalPages={pages}
      currentPage={Math.min(page, pages) - 1}
      getPageHref={pageHref}
      ariaLabel={t(manageMembersMessages.pages)}
      prevLabel={t(manageMembersMessages.previous)}
      nextLabel={t(manageMembersMessages.next)}
      pageLabel={t(manageMembersMessages.page)}
    />
  );
}

/**
 * The members section, in whichever state the answer leaves it.
 *
 * @param props The group and what the root loader read about it.
 * @returns The section's body.
 */
function Members({
  content,
  data,
}: {
  content: RootData['content'];
  data: GroupMembersData | undefined;
}) {
  const { t } = useIdentityUI();
  const members = data?.group === content.id ? data.members : null;
  if (!members) {
    return <p className="identity-note">{t(messages.refused)}</p>;
  }
  if (!members.members_total) {
    return <p className="identity-note">{t(messages.noMembers)}</p>;
  }
  const query = data?.query ?? '';
  let list: ReactNode;
  if (!members.items.length) {
    // Only a search can come back empty: a group with nobody in it says so
    // before there is anything to list.
    list = <p className="identity-note">{t(messages.noMatch, { query })}</p>;
  } else {
    list = (
      <div className="identity-member-results">
        <ul>
          {members.items.map((member) => (
            <MemberRow key={member.id} member={member} groupId={content.id} />
          ))}
        </ul>
        <MembersPagination total={members.items_total} page={data?.page ?? 1} />
      </div>
    );
  }
  return (
    <>
      <MembersCount
        total={members.members_total}
        direct={members.direct_members_total}
      />
      <MemberSearch query={query} />
      {list}
    </>
  );
}

function Body({
  content,
  data,
}: {
  content: RootData['content'];
  data?: GroupMembersData;
}) {
  const { t, Link, toPath } = useIdentityUI();
  const members = data?.group === content.id ? data.members : null;
  const title = content.title || content.id;
  return (
    <>
      <h1 className="documentFirstHeading">{title}</h1>
      {content.description ? (
        <p className="documentDescription">{content.description}</p>
      ) : null}

      <GroupLinks
        className="identity-group-view__parents"
        title={t(messages.partOf)}
        groups={members?.parent_groups ?? []}
      />
      <GroupLinks
        className="identity-group-view__nested"
        title={t(messages.nested)}
        help={t(messages.nestedHelp)}
        groups={members?.nested_groups ?? []}
      />

      <section className="identity-group-view__members">
        <div className="identity-group-view__members-header">
          <h2>{t(messages.members)}</h2>
          {members?.can_manage ? (
            <Link
              className="identity-group-view__manage"
              href={manageMembersUrl(toPath(content['@id']))}
            >
              {t(messages.manage)}
            </Link>
          ) : null}
        </div>
        <Members content={content} data={data} />
      </section>
    </>
  );
}

export default function GroupView() {
  const root = useRouteLoaderData('root') as RootData | undefined;
  // The site's own, as Aurora's default view renders its content in.
  const Container = config.getComponent('Container').component!;
  if (!root) return null;
  return (
    <Container width="default" className="identity-group-view">
      <AuroraIdentityUI>
        <Body content={root.content} data={root[GROUP_MEMBERS_KEY]} />
      </AuroraIdentityUI>
    </Container>
  );
}
