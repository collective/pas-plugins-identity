/**
 * Find people and groups, pick several, and add them in one go.
 *
 * The Volto add-on's `AddMembers`, with Quanta's widgets. The search is
 * plone.restapi's own, sent by the page that owns this form; what is picked
 * survives the next search, so somebody can look for three people by three
 * names and add all of them with one request.
 * @module components/ManageMembers/AddMembers
 */
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Button, Checkbox, SearchField } from '@plone/quanta';
import {
  manageMembersMessages as messages,
  SEARCH_DELAY,
  useIdentityUI,
} from '@plone-collective/identity-core';
import type { Candidate } from '@plone-collective/identity-core';

export interface AddMembersProps {
  /** What was searched for. */
  query: string;
  /** Called, after a pause in typing, with what is in the box. */
  onQuery: (query: string) => void;
  /** What the search found. */
  candidates: Candidate[];
  /** Whether a search is on its way. */
  searching: boolean;
  /** Whether a change of members is being saved. */
  busy: boolean;
  /** Called with everybody picked; the selection is cleared. */
  onAdd: (selected: Candidate[]) => void;
}

/**
 * The form.
 *
 * @param props The search, what it found, and what to do with the picks.
 * @returns The form.
 */
export default function AddMembers({
  query,
  onQuery,
  candidates,
  searching,
  busy,
  onAdd,
}: AddMembersProps) {
  const { t } = useIdentityUI();
  const [text, setText] = useState(query);
  const [selected, setSelected] = useState<Candidate[]>([]);

  useEffect(() => {
    const next = text.trim();
    if (next === query) return undefined;
    const timer = setTimeout(() => onQuery(next), SEARCH_DELAY);
    return () => clearTimeout(timer);
  }, [text, query, onQuery]);

  const isSelected = (candidate: Candidate) =>
    selected.some((s) => s.id === candidate.id);
  const toggle = (candidate: Candidate) =>
    setSelected((current) =>
      current.some((s) => s.id === candidate.id)
        ? current.filter((s) => s.id !== candidate.id)
        : [...current, candidate],
    );

  let found: ReactNode = null;
  if (query && searching) {
    found = (
      <p className="identity-note" role="status">
        {t(messages.searching)}
      </p>
    );
  } else if (query && !candidates.length) {
    found = <p className="identity-note">{t(messages.nothing, { query })}</p>;
  } else if (query) {
    found = (
      <ul className="identity-add-members__candidates">
        {candidates.map((candidate) => (
          <li key={`${candidate.type}:${candidate.id}`}>
            <Checkbox
              isSelected={isSelected(candidate)}
              isDisabled={busy}
              onChange={() => toggle(candidate)}
            >
              <span>{candidate.title}</span>
              {candidate.type === 'group' ? (
                <span className="identity-members__badge">
                  {t(messages.group)}
                </span>
              ) : null}
              {candidate.detail ? (
                <span className="identity-note">{candidate.detail}</span>
              ) : null}
            </Checkbox>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section className="identity-add-members identity-panel__section">
      <h2>{t(messages.addHeading)}</h2>
      <SearchField
        label={t(messages.addSearch)}
        placeholder={t(messages.addPlaceholder)}
        value={text}
        onChange={setText}
      />
      {found}
      {selected.length ? (
        <div className="identity-add-members__selected">
          <span>{t(messages.selected)}:</span>
          {selected.map((candidate) => (
            <span
              key={`${candidate.type}:${candidate.id}`}
              className="identity-members__badge"
            >
              {candidate.title}
              <button
                type="button"
                className="identity-add-members__unselect"
                aria-label={t(messages.unselect, { name: candidate.title })}
                disabled={busy}
                onClick={() => toggle(candidate)}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      ) : null}
      <Button
        variant="primary"
        accent
        isDisabled={busy || !selected.length}
        onPress={() => {
          onAdd(selected);
          setSelected([]);
        }}
      >
        {t(messages.add, { count: selected.length })}
      </Button>
    </section>
  );
}
