/**
 * The pages of a group's members, and the URL they are kept in.
 *
 * The Volto add-on's `MembersPagination`, with Quanta's pagination: the page
 * is kept in the URL as `?page=`, counted from 1, so a page can be linked to
 * and the back button returns to the one before. Every other parameter is
 * kept, so paging a search stays within the search.
 * @module components/ManageMembers/MembersPagination
 */
import { useSearchParams } from 'react-router';
import { Pagination } from '@plone/quanta';
import {
  manageMembersMessages as messages,
  memberPageOf,
  MEMBERS_PAGE_SIZE,
  PAGE_PARAMETER,
  useIdentityUI,
} from '@plone-collective/identity-core';

export interface MembersPaginationProps {
  /** How many rows there are on every page together. */
  total: number;
  /** How many rows a page holds. */
  pageSize?: number;
}

/**
 * The pagination, or nothing for a single page.
 *
 * @param props How many rows there are, and how many a page holds.
 * @returns The pagination.
 */
export default function MembersPagination({
  total,
  pageSize = MEMBERS_PAGE_SIZE,
}: MembersPaginationProps) {
  const { t } = useIdentityUI();
  const [params, setParams] = useSearchParams();
  const pages = Math.ceil(total / pageSize);
  if (pages <= 1) return null;
  const page = memberPageOf(params.toString());

  const onPageChange = (index: number) => {
    const next = new URLSearchParams(params);
    if (index > 0) {
      next.set(PAGE_PARAMETER, String(index + 1));
    } else {
      next.delete(PAGE_PARAMETER);
    }
    setParams(next);
  };

  return (
    <Pagination
      className="identity-members-pagination"
      aria-label={t(messages.pages)}
      prevLabel={t(messages.previous)}
      nextLabel={t(messages.next)}
      pageLabel={t(messages.page)}
      // Quanta's counts from 0; a page past the end shows the last one.
      currentPage={Math.min(page, pages) - 1}
      totalPages={pages}
      onPageChange={onPageChange}
    />
  );
}
