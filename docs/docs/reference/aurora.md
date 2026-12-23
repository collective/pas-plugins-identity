---
myst:
  html_meta:
    "description": "The routes, slots, and settings the aurora-identity add-on registers in a Plone Aurora project."
    "property=og:description": "The routes, slots, and settings the aurora-identity add-on registers in a Plone Aurora project."
    "property=og:title": "Aurora add-on"
    "keywords": "Plone, pas.plugins.identity, Plone Aurora, aurora-identity, routes, slots, settings"
---

(reference-aurora)=

# Aurora add-on

Everything `@plone-collective/aurora-identity` adds to a Plone Aurora project.

<!-- source: packages/aurora-identity/index.ts -->

## The package

| | |
|---|---|
| Name | `@plone-collective/aurora-identity` |
| Developed against Plone Aurora | 1.0.0-alpha.38 |
| Depends on | `@plone-collective/identity-core` |
| Peer dependencies | React 19, `react-router`, `react-aria-components`, `i18next`, `react-i18next`, `@plone/components`, `@plone/icons`, `@plone/layout`, `@plone/quanta`, `@plone/react-router`, `@plone/registry` |
| Entry point | `index.ts`, shipped as source, the way Aurora's own add-ons are |

<!-- source: packages/aurora-identity/package.json, aurora/pnpm-workspace.yaml -->

## Routes

| Path | File | Where | Needs |
|---|---|---|---|
| `/login` | `routes/login.tsx` | Aurora's own route, given this file in place of `@plone/cmsui`'s | — |
| `/login-identity/start/:provider` | `routes/start.ts` | Top of the route tree | — |
| `/login-identity` | `routes/callback.tsx` | Top of the route tree | — |
| `/@@identities` | `routes/identities.tsx` | Under `@plone/cmsui`'s layout | signed in |
| `/@@confirm-email` | `routes/confirm-email.tsx` | Under `@plone/cmsui`'s layout | signed in |
| `/@@complete-profile` | `routes/complete-profile.tsx` | Under `@plone/cmsui`'s layout | signed in |
| `/@@applications` | `routes/applications.tsx` | Under `@plone/cmsui`'s layout | signed in, `server` layer |
| `/@@oauth-consent` | `routes/oauth-consent.tsx` | Under `@plone/cmsui`'s layout | signed in, `server` layer |
| `/@@oauth-authorize`, `/@@oauth-token`, `/@@oauth-jwks`, `/@@oauth-userinfo`, `/.well-known/openid-configuration` | `routes/oauth.ts` | Top of the route tree | `server` layer |
| `/acl_users/credentials_cookie_auth/require_login` | `routes/require-login.ts` | Top of the route tree | — |

<!-- source: packages/aurora-identity/index.ts, packages/aurora-identity/lib/paths.ts, packages/aurora-identity/lib/gate.ts -->

A route registered under `@plone/cmsui`'s layout renders inside the CMS UI's
frame, with its toolbar and Quanta's stylesheet, which styles the Quanta text
field and tabs the add-on lends the core. Where that layout is not installed,
the route is registered at the top of the tree instead.

The CMS UI draws its toolbar only for a user who can edit the content. For
anybody else, every account page but the consent screen starts with a link
back to the site: to the `came_from` the page was opened with, else to the
page of the site the browser came from, else to `/`.

The backend's user menu links to these paths once the site applies the
`pas.plugins.identity:aurora` profile. See
{ref}`reference-install-profiles-aurora`.

`/login` keeps Aurora's route and changes the file it renders. When no route
renders `@plone/cmsui/routes/auth/login.tsx`, the add-on leaves `/login` as it is
and warns while the site is built.

<!-- source: packages/aurora-identity/lib/routes.ts -->

The `/@@oauth-*` routes and `/.well-known/openid-configuration` pass the request
on to the backend. `/@@oauth-authorize` also sends the session's token as a
bearer token. `require_login` sends the visitor to `/login`, keeping the
request to come back to.

<!-- source: packages/aurora-identity/lib/oauth.ts, packages/aurora-identity/routes/require-login.ts -->

## Slots

| Name | Slot | Draws |
|---|---|---|
| `IdentityTools` | `authenticatedTools` | Links to `/@@identities` and, where the `server` layer is installed, to `/@@applications` |
| `IdentityProfileGate` | `authenticatedTools` | Nothing. Sends a user whose profile is incomplete to `/@@complete-profile` |

<!-- source: packages/aurora-identity/index.ts, packages/aurora-identity/slots/IdentityTools.tsx, packages/aurora-identity/slots/ProfileGate.tsx -->

(reference-aurora-settings)=

## Settings

Read on the server, at run time. The environment variable wins over
`config.settings.identity`.

| Setting | Environment variable | Default | Does |
|---|---|---|---|
| `showPloneLogin` | `IDENTITY_SHOW_PLONE_LOGIN` | `false` | Offer Plone's password form beside the providers |
| `redirectToSoleProvider` | `IDENTITY_REDIRECT_TO_SOLE_PROVIDER` | `true` | Start a sole provider's sign-in at once, unless the visit asks to choose |
| — | `IDENTITY_FEATURE_TTL` | 300 | Seconds to keep the answer to whether the `server` layer is installed, per backend |

<!-- source: packages/aurora-identity/lib/settings.ts, packages/aurora-identity/lib/features.ts -->

The add-on calls the backend at Aurora's own `PLONE_API_PATH`, from Aurora's
server.

<!-- source: packages/aurora-identity/lib/backend.ts -->

## Not in this add-on

| What | Where |
|---|---|
| The provider and client control panels | The Volto add-on |
| The first-login route | Neither add-on routes to it |

<!-- source: docs/docs/concepts/frontends.md, What Aurora does not have yet -->

## Related

- {doc}`/how-to-guides/install/aurora`—install it
- {doc}`frontend`—the Volto add-on
- {doc}`/concepts/frontends`—why there are two add-ons, and what they share
