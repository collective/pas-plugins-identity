/**
 * A translated message with an element in one of its placeholders.
 *
 * Core's translate function fills placeholders with text. A message such as
 * "Secret for {clientId}" wants the id in a `<code>`, and only the
 * translation knows where in the sentence it goes. So the placeholder is
 * filled with a marker no sentence contains, and the text is split there.
 * @module components/ControlPanel/richText
 */
import type { ReactNode } from 'react';
import type {
  MessageDescriptor,
  MessageValues,
  Translate,
} from '@plone-collective/identity-core';

/** What stands in for the element while the message is translated. */
const MARKER = '\u0000';

/**
 * Translate a message, putting an element where one placeholder goes.
 *
 * @param t The translate function.
 * @param message The message.
 * @param values The other placeholders' values.
 * @param name The placeholder the element takes.
 * @param element The element.
 * @returns The sentence, with the element in it.
 */
export function richText(
  t: Translate,
  message: MessageDescriptor,
  values: MessageValues,
  name: string,
  element: ReactNode,
): ReactNode {
  const [before, ...rest] = t(message, { ...values, [name]: MARKER }).split(
    MARKER,
  );
  if (!rest.length) return before;
  return (
    <>
      {before}
      {element}
      {rest.join('')}
    </>
  );
}
