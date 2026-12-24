/**
 * The search box on a group's members page, and the URL it writes to.
 *
 * The Volto add-on's `MemberSearch`, on Aurora's router: the query lives in
 * the URL, as `?q=`, so a search can be linked to and the back button leaves
 * it. The box runs ahead of the URL: what is typed is written there once
 * typing pauses, replacing the location rather than pushing one, because
 * every pause in typing is not somewhere the back button should stop. A new
 * search starts from the first page: `?q=` is written alone.
 * @module components/ManageMembers/MemberSearch
 */
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { SearchField } from '@plone/quanta';
import {
  manageMembersMessages as messages,
  memberQueryOf,
  QUERY_PARAMETER,
  SEARCH_DELAY,
  useIdentityUI,
} from '@plone-collective/identity-core';

/**
 * The search box.
 *
 * @returns The box.
 */
export default function MemberSearch() {
  const { t } = useIdentityUI();
  const [params, setParams] = useSearchParams();
  const query = memberQueryOf(params.toString());
  // What is in the box, which runs ahead of the URL by the search delay.
  const [text, setText] = useState(query);

  useEffect(() => {
    const next = text.trim();
    if (next === query) return undefined;
    const timer = setTimeout(() => {
      setParams(next ? { [QUERY_PARAMETER]: next } : {}, { replace: true });
    }, SEARCH_DELAY);
    return () => clearTimeout(timer);
  }, [text, query, setParams]);

  return (
    <div className="identity-member-search">
      <SearchField
        label={t(messages.search)}
        placeholder={t(messages.searchPlaceholder)}
        value={text}
        onChange={setText}
      />
    </div>
  );
}
