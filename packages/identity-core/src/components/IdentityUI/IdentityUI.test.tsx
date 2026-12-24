import { describe, expect, it } from 'vitest';
import React from 'react';
import { render } from '../../testing';

import { Tab as AriaTab } from 'react-aria-components';
import type { TabProps } from 'react-aria-components';

import { IdentityUIProvider, useIdentityUI } from './IdentityUI';
import IdentitiesList from '../Identities/IdentitiesList';
import MemberRow from '../GroupView/MemberRow';
import PasswordForm from '../Login/PasswordForm';
import type { TextFieldProps } from '../TextField/TextField';

/** A frontend's own text field: only its label, to tell it apart. */
function FrontendTextField({ label }: TextFieldProps) {
  return <p className="frontend-field">{label}</p>;
}

/** A frontend's own tab: React Aria's, with a class of its own. */
function FrontendTab(props: TabProps) {
  return <AriaTab {...props} className="frontend-tab" />;
}

/** Print the paths the components below would link to. */
function Paths() {
  const { paths } = useIdentityUI();
  return <output>{paths.passwordReset}</output>;
}

describe('IdentityUIProvider', () => {
  it("links to Volto's pages when a frontend names none", () => {
    render(<Paths />);

    expect(document.querySelector('output')?.textContent).toBe(
      '/passwordreset',
    );
  });

  it("links to the frontend's own pages when it names them", () => {
    render(
      <IdentityUIProvider paths={{ passwordReset: '/reset-password' }}>
        <Paths />
      </IdentityUIProvider>,
    );

    expect(document.querySelector('output')?.textContent).toBe(
      '/reset-password',
    );
  });

  it("sends the password form's reset link there", () => {
    render(
      <IdentityUIProvider paths={{ passwordReset: '/reset-password' }}>
        <PasswordForm loading={false} onSubmit={() => {}} />
      </IdentityUIProvider>,
    );

    expect(
      document.querySelector('a[href="/reset-password"]')?.textContent,
    ).toBe('Forgot your password?');
  });

  it('turns a backend URL into a path by dropping its origin', () => {
    render(
      <ul>
        <MemberRow
          groupId="staff"
          member={{
            '@id': 'x',
            id: 'alice',
            fullname: 'Alice',
            login: 'alice',
            profile_url: 'https://backend.example/identity-profiles/alice',
            through: ['staff'],
            type: 'user',
          }}
        />
      </ul>,
    );

    expect(document.querySelector('a')?.getAttribute('href')).toBe(
      '/identity-profiles/alice',
    );
  });

  it("turns it into a path the frontend's way when it lends one", () => {
    render(
      <IdentityUIProvider
        toPath={(url) => url.replace('https://backend.example/api', '')}
      >
        <ul>
          <MemberRow
            groupId="staff"
            member={{
              '@id': 'x',
              id: 'alice',
              fullname: 'Alice',
              login: 'alice',
              profile_url:
                'https://backend.example/api/identity-profiles/alice',
              through: ['staff'],
              type: 'user',
            }}
          />
        </ul>
      </IdentityUIProvider>,
    );

    expect(document.querySelector('a')?.getAttribute('href')).toBe(
      '/identity-profiles/alice',
    );
  });

  it("renders React Aria's text field when a frontend lends none", () => {
    render(<PasswordForm loading={false} onSubmit={() => {}} />);

    expect(document.querySelectorAll('.react-aria-TextField')).toHaveLength(2);
  });

  it("renders the frontend's own text field when it lends one", () => {
    render(
      <IdentityUIProvider components={{ TextField: FrontendTextField }}>
        <PasswordForm loading={false} onSubmit={() => {}} />
      </IdentityUIProvider>,
    );

    const fields = document.querySelectorAll('.frontend-field');
    expect([...fields].map((field) => field.textContent)).toEqual([
      'Login name',
      'Password',
    ]);
    expect(document.querySelector('.react-aria-TextField')).toBeNull();
  });

  it("renders the frontend's own tabs, keeping the defaults it leaves out", () => {
    render(
      <IdentityUIProvider components={{ Tab: FrontendTab }}>
        <IdentitiesList
          identities={[]}
          available={[]}
          emails={[]}
          canSignInWithLink={false}
          loading={false}
          busy={false}
          emailSent={false}
          onLink={() => {}}
          onVerifyEmail={() => {}}
          onUnlink={() => {}}
        />
      </IdentityUIProvider>,
    );

    expect(document.querySelectorAll('.frontend-tab')).toHaveLength(2);
    expect(document.querySelector('.react-aria-TabList')).not.toBeNull();
  });
});
