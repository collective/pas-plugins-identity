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

Each page's path, in Aurora and in Volto, is in {doc}`pages`.

| Page | Path | File | Where | Needs |
|---|---|---|---|---|
| `login` | `/login` | `routes/login.tsx` | Aurora's own route, given this file in place of `@plone/cmsui`'s | — |
| `fallbackLogin` | `/fallback_login` | `@plone/cmsui`'s own login page | Under `@plone/cmsui`'s layout | — |
| `callback` | `/login-identity` | `routes/callback.tsx` | Top of the route tree | — |
| `signInMethods` | `/@@identity/sign-in-methods` | `routes/identities.tsx` | Under `@plone/cmsui`'s layout | signed in |
| `confirmEmail` | `/@@identity/confirm-email` | `routes/confirm-email.tsx` | Under `@plone/cmsui`'s layout | signed in |
| `completeProfile` | `/@@identity/complete-profile` | `routes/complete-profile.tsx` | Under `@plone/cmsui`'s layout | signed in |
| `firstLogin` | `/@@identity/first-login` | `routes/first-login.tsx` | Under `@plone/cmsui`'s layout | signed in |
| `loginHandoff` | `/@@identity/login-handoff` | `routes/login-handoff.tsx` | Under `@plone/cmsui`'s layout | signed in |
| `applications` | `/@@identity/applications` | `routes/applications.tsx` | Under `@plone/cmsui`'s layout | signed in, `server` layer |
| `oauthConsent` | `/@@oauth-consent` | `routes/oauth-consent.tsx` | Under `@plone/cmsui`'s layout | signed in, `server` layer |
| `providers` | `/@@controlpanel/identity-providers` | `routes/providers-controlpanel.tsx` | Under `@plone/cmsui`'s layout | signed in |
| `providersSettings` | `/@@controlpanel/identity-providers/settings` | `routes/providers-settings.tsx` | Under `@plone/cmsui`'s layout | signed in |
| `providerAdd` | `/@@controlpanel/identity-providers/add` | `routes/provider-form.tsx` | Under `@plone/cmsui`'s layout | signed in |
| `providerEdit` | `/@@controlpanel/identity-providers/:providerId/edit` | `routes/provider-form.tsx` | Under `@plone/cmsui`'s layout | signed in |
| `clients` | `/@@controlpanel/identity-clients` | `routes/clients-controlpanel.tsx` | Under `@plone/cmsui`'s layout | signed in, `server` layer |
| `userAccount` | `/@@controlpanel/users/:userid/account` | `routes/user-account.tsx` | Under `@plone/cmsui`'s layout | signed in |
| `manageMembers` | `/@@manage-members/*` | `routes/manage-members.tsx` | Under `@plone/cmsui`'s layout | signed in |

<!-- source: packages/aurora-identity/index.ts, packages/aurora-identity/lib/paths.ts, packages/aurora-identity/lib/gate.ts -->

A signed-in page calls the backend as the signed-in user, so the backend
decides who may use it: the control panels and a user's account need the
permissions {doc}`permissions` lists, and a group's members page needs leave to
manage the group.

<!-- source: packages/aurora-identity/lib/admin.ts, packages/aurora-identity/routes/manage-members.tsx -->

The control panel routes have static segments, so React Router ranks them
ahead of `@plone/cmsui`'s `@@controlpanel/:id`. `/@@manage-members/*` puts the
group's path after the page's, the way `@plone/cmsui` places `@@sharing`, so
Aurora loads the group as the page's content.

The routes that draw nothing:

| Path | File | Where | Needs |
|---|---|---|---|
| `/login-identity/start/:provider` | `routes/start.ts` | Top of the route tree | — |
| `/@@oauth-authorize`, `/@@oauth-token`, `/@@oauth-jwks`, `/@@oauth-userinfo`, `/.well-known/openid-configuration` | `routes/oauth.ts` | Top of the route tree | `server` layer |
| `/acl_users/credentials_cookie_auth/require_login` | `routes/require-login.ts` | Top of the route tree | — |

<!-- source: packages/aurora-identity/index.ts -->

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
| `IdentityTools` | `authenticatedTools` | Links to `/@@identity/sign-in-methods` and, where the `server` layer is installed, to `/@@identity/applications` |
| `IdentityProfileGate` | `authenticatedTools` | Nothing. Sends a user whose profile is incomplete to `/@@identity/complete-profile`, or to `/@@identity/confirm-email` when it waits only on an address confirmation |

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

## Blocks

<!-- source: packages/aurora-identity/blocks/SignIn/index.ts, packages/aurora-identity/blocks/SignIn/View.tsx, packages/aurora-identity/config/server.ts -->

| Block | `@type` | Page block chooser | Grid block chooser |
|---|---|---|---|
| Sign-in | `identitySignIn` | No, `restricted: true` | Yes, where the project has a grid block |

The block shows what the Volto add-on's does, with the same sidebar fields.
See {doc}`frontend`, under Blocks.
What it shows comes from the root loader, which asks the backend for it only on
a page holding the block. The block renders in the browser only.

The sidebar is drawn by Aurora from the block's schema. A block just added in
the editor greets the user by their userid until the page is saved and opened
again.

## Views

<!-- source: packages/aurora-identity/views/ProfileView.tsx, packages/aurora-identity/views/GroupView.tsx, packages/aurora-identity/config/server.ts -->

| Registration | Content type | Shows |
|---|---|---|
| `config.views.contentTypesViews` | `UserProfile` | The person's picture, name and description. A link to their account page, for a reader with the `plone_setup` action |
| `config.views.contentTypesViews` | `UserGroup` | The member counts, the groups nested in and around it, and its members ten at a time. A link to its members page, for a reader whose `can_manage` is true |

The group's members come from the root loader, for the `?q=` and `?page=` the
URL holds, counted from 1. The search is a form and the pages are links, so both
work before the browser runs any script.

Aurora has no users control panel, so the Profile view is where a Manager
reaches a person's account page from, beside the group's members page.

## Widgets

<!-- source: packages/aurora-identity/index.ts, packages/aurora-identity/components/Widgets/ -->

| Name | Used for |
|---|---|
| `provider_icon` | The SVG icon field on the provider form |
| `identity_string_list` | An ordered list of strings. A Profile's email addresses use it |
| `identity_object_list` | An ordered list of objects an item schema describes |

They are the names the Volto add-on registers, so a field asks for one name and
gets the widget of whichever frontend renders it. The list widgets are built on
`@plone/cmsui`'s object list, in its table layout. A repeated address is refused
when the list changes, with the error on the field.

## Differences from the Volto add-on

Both add-ons have the same pages, blocks, views and widgets. These differ in
how they look or behave:

| What | Volto | Aurora |
|---|---|---|
| The outcome of a change on a control panel or members page | A toast | A status line on the page |
| A form's fieldsets | Tabs | One after the other |
| A control panel list's actions: settings, add, export | In the toolbar | In the page's header |
| Searching a group's members | As you type | A form with a button |
| The `belowTitle` slot on a Profile or group | Rendered | Not rendered |
| A user without a picture, in the user menu | Their initials | Aurora's user icon |

<!-- source: packages/aurora-identity/components/ControlPanel/, packages/aurora-identity/views/GroupView.tsx, packages/volto-identity/src/components/Views/BelowTitleSlot.tsx -->

## Related

- {doc}`pages`—every page at its path in both frontends, side by side
- {doc}`/how-to-guides/install/aurora`—install it
- {doc}`frontend`—the Volto add-on
- {doc}`/concepts/frontends`—why there are two add-ons, and what they share
