---
myst:
  html_meta:
    "description": "Every page the identity add-ons render, at its path in Volto and in Plone Aurora, with both side by side."
    "property=og:description": "Every page the identity add-ons render, at its path in Volto and in Plone Aurora, with both side by side."
    "property=og:title": "Pages in both frontends"
    "keywords": "Plone, pas.plugins.identity, Volto, Plone Aurora, routes, pages, paths"
---

(reference-pages)=

# Pages in both frontends

The Volto add-on and the Aurora add-on render the same pages.
This page lists each one at its path in both frontends.
What each add-on renders a page with is in {doc}`frontend` and {doc}`aurora`.

<!-- source: packages/identity-core/src/helpers/pages.ts -->

## The rule

Every page one add-on has, the other has too.
`IDENTITY_PAGES`, in `@plone-collective/identity-core`, names them, and each add-on maps every name to a path in its `PATHS`.
A test in each add-on fails when a name has no route there:

| Add-on | Test | Checks |
|---|---|---|
| Volto | `src/config/routes.test.ts` | Every `PATHS` entry has a route in `config.addonRoutes` |
| Aurora | `index.test.ts` | Every `PATHS` entry has a route in the installed route tree |

<!-- source: packages/volto-identity/src/config/routes.test.ts, packages/aurora-identity/index.test.ts -->

The same goes for what is not a page.
`IDENTITY_BLOCKS`, `IDENTITY_CONTENT_TYPES` and `IDENTITY_WIDGETS` name the blocks, the content types given a view, and the widgets, and both add-ons test their registrations against them.

<!-- source: packages/identity-core/src/constants/registrations.ts, packages/volto-identity/src/config/registrations.test.ts -->

## The account namespace

The pages a signed-in user visits for their own account are under one prefix, `/identity` in Volto and `/@@identity` in Aurora.

| Page | Name | Volto | Aurora | Layer |
|---|---|---|---|---|
| Sign-in methods | `signInMethods` | `/identity/sign-in-methods` | `/@@identity/sign-in-methods` | core |
| Authorized applications | `applications` | `/identity/applications` | `/@@identity/applications` | server |
| Confirm an address | `confirmEmail` | `/identity/confirm-email` | `/@@identity/confirm-email` | core |
| Complete the profile | `completeProfile` | `/identity/complete-profile` | `/@@identity/complete-profile` | core |
| First sign-in | `firstLogin` | `/identity/first-login` | `/@@identity/first-login` | core |
| Hand the token to a local application | `loginHandoff` | `/identity/login-handoff` | `/@@identity/login-handoff` | core |

<!-- source: packages/volto-identity/src/config/paths.ts, packages/aurora-identity/lib/paths.ts -->

Volto's prefix has no `@@`, because Volto treats a path segment starting with `@@` as a backend view and loads it from the backend.
Aurora's follows `@plone/cmsui`, whose own account pages, such as `@@personal-preferences`, are at `@@` paths.

<!-- source: packages/identity-core/src/helpers/navigate.ts -->

## Pages with a place of their own

These pages keep a path that something outside the add-on already knows.

| Page | Name | Volto | Aurora | Layer | Known by |
|---|---|---|---|---|---|
| Login | `login` | `/login`, `/**/login` | `/login` | core | Both frontends |
| Password form | `fallbackLogin` | `/fallback_login` | `/fallback_login` | core | Operators, from `volto-authomatic` |
| Callback | `callback` | `/login-identity` | `/login-identity` | core | Every provider, as its redirect URI |
| Consent | `oauthConsent` | `/oauth-consent` | `/@@oauth-consent` | server | The site's `server_consent_url` |
| Identity providers | `providers` | `/controlpanel/identity-providers` | `/@@controlpanel/identity-providers` | core | Site Setup |
| Provider settings | `providersSettings` | `/controlpanel/identity-providers/settings` | `/@@controlpanel/identity-providers/settings` | core | Site Setup |
| Add a provider | `providerAdd` | `/controlpanel/identity-providers/add` | `/@@controlpanel/identity-providers/add` | core | Site Setup |
| Edit a provider | `providerEdit` | `/controlpanel/identity-providers/:providerId/edit` | `/@@controlpanel/identity-providers/:providerId/edit` | core | Site Setup |
| OAuth clients | `clients` | `/controlpanel/identity-clients` | `/@@controlpanel/identity-clients` | server | Site Setup |
| A user's account | `userAccount` | `/controlpanel/users/:userid/account` | `/@@controlpanel/users/:userid/account` | core | The users control panel, and a group's members |
| A group's members | `manageMembers` | the group's path, then `/manage-members` | `/@@manage-members`, then the group's path | core | The group's view |

<!-- source: packages/volto-identity/src/config/paths.ts, packages/aurora-identity/lib/paths.ts -->

`/**/login` is a Volto convention: Volto's own login page answers below any item.
Aurora has no such route.

A group's members page follows each frontend's convention for a page about an item: after the item's path in Volto, like `/sharing`, and before it in Aurora, like `@@sharing`.

## Routes that are not pages

Aurora has routes Volto does not, because Aurora does on its server what a Volto deployment does elsewhere.
They draw nothing, so the rule does not cover them.

| Route | Does | Why only in Aurora |
|---|---|---|
| `/login-identity/start/:provider` | Starts a sign-in with a provider | Aurora starts a sign-in on its server; Volto starts it in the browser |
| `/@@oauth-authorize`, `/@@oauth-token`, `/@@oauth-jwks`, `/@@oauth-userinfo`, `/.well-known/openid-configuration` | Passes the request on to the backend | In front of Volto, a reverse proxy rule sends these to the backend. See {doc}`/concepts/federation` |
| `/acl_users/credentials_cookie_auth/require_login` | Sends Plone's login challenge to `/login`, keeping the request to come back to | Plone's challenge lands at the site's public address, which is Aurora's |

<!-- source: packages/aurora-identity/index.ts -->

## Old paths

The pages now in the account namespace had paths of their own up to `1.0.0a18`.
Volto redirects each old path to the new one, keeping the query string, until the first beta release.

| Old path in Volto | Old path in Aurora | Now |
|---|---|---|
| `/identities` | `/@@identities` | `signInMethods` |
| `/applications` | `/@@applications` | `applications` |
| `/confirm-email` | `/@@confirm-email` | `confirmEmail` |
| `/first-login` | — | `firstLogin` |
| `/login-handoff` | — | `loginHandoff` |
| — | `/@@complete-profile` | `completeProfile` |

<!-- source: packages/volto-identity/src/config/paths.ts, LEGACY_PATHS -->

Aurora keeps no redirects: its pages were never released at the old paths.
The backend's user menu moves to the new paths in the upgrade to profile version 1015.
See {doc}`install-profiles`.

(reference-pages-side-by-side)=

## Side by side

Each pair shows the same page in Volto, on the left, and in Aurora, on the right.
The Volto captures come from the demo stack and the Aurora ones from the Aurora add-on's acceptance stack, so the sites and the people in them differ.

### Login

`````{grid} 1 1 2 2
:gutter: 2

````{grid-item}
```{image} /_static/screens/login-volto.png
:alt: The login page in Volto, offering the site's identity providers as buttons
```
````

````{grid-item}
```{image} /_static/screens/login-aurora.png
:alt: The login page in Plone Aurora, offering the same identity providers as buttons inside Aurora's frame
```
````

`````

### Sign-in methods

`````{grid} 1 1 2 2
:gutter: 2

````{grid-item}
```{image} /_static/screens/sign-in-methods-volto.png
:alt: The sign-in methods page in Volto, listing the identities linked to the signed-in user
```
````

````{grid-item}
```{image} /_static/screens/sign-in-methods-aurora.png
:alt: The sign-in methods page in Plone Aurora, listing the identities linked to the signed-in user inside the CMS UI's frame
```
````

`````

### Complete the profile

`````{grid} 1 1 2 2
:gutter: 2

````{grid-item}
```{image} /_static/screens/complete-profile-volto.png
:alt: The complete-profile page in Volto, naming the fields the profile is missing and linking to its edit form
```
````

````{grid-item}
```{image} /_static/screens/complete-profile-aurora.png
:alt: The complete-profile page in Plone Aurora, naming the fields the profile is missing and linking to its edit form
```
````

`````

### Hand the token to a local application

`````{grid} 1 1 2 2
:gutter: 2

````{grid-item}
```{image} /_static/screens/login-handoff-volto.png
:alt: The token handoff page in Volto, asking whether to give a local application the session's token
```
````

````{grid-item}
```{image} /_static/screens/login-handoff-aurora.png
:alt: The token handoff page in Plone Aurora, asking whether to give a local application the session's token
```
````

`````

### Identity providers

`````{grid} 1 1 2 2
:gutter: 2

````{grid-item}
```{image} /_static/screens/providers-volto.png
:alt: The identity providers control panel in Volto, listing the configured providers
```
````

````{grid-item}
```{image} /_static/screens/providers-aurora.png
:alt: The identity providers control panel in Plone Aurora, listing the configured providers
```
````

`````

### Edit a provider

`````{grid} 1 1 2 2
:gutter: 2

````{grid-item}
```{image} /_static/screens/provider-edit-volto.png
:alt: A provider's edit form in Volto, with its fieldsets as tabs
```
````

````{grid-item}
```{image} /_static/screens/provider-edit-aurora.png
:alt: A provider's edit form in Plone Aurora, with its fieldsets one after the other
```
````

`````

### OAuth clients

`````{grid} 1 1 2 2
:gutter: 2

````{grid-item}
```{image} /_static/screens/clients-volto.png
:alt: The OAuth clients control panel in Volto, listing the registered clients
```
````

````{grid-item}
```{image} /_static/screens/clients-aurora.png
:alt: The OAuth clients control panel in Plone Aurora, listing the registered clients
```
````

`````

### A user's account

`````{grid} 1 1 2 2
:gutter: 2

````{grid-item}
```{image} /_static/screens/user-account-volto.png
:alt: A user's account page in Volto, with their linked identities, addresses and recent sign-ins
```
````

````{grid-item}
```{image} /_static/screens/user-account-aurora.png
:alt: A user's account page in Plone Aurora, with their linked identities, addresses and recent sign-ins
```
````

`````

### A group's members

`````{grid} 1 1 2 2
:gutter: 2

````{grid-item}
```{image} /_static/screens/manage-members-volto.png
:alt: A group's members page in Volto, with a search to add people and the current members
```
````

````{grid-item}
```{image} /_static/screens/manage-members-aurora.png
:alt: A group's members page in Plone Aurora, with a search to add people and the current members
```
````

`````

### A Profile

`````{grid} 1 1 2 2
:gutter: 2

````{grid-item}
```{image} /_static/screens/profile-view-volto.png
:alt: A user's Profile in Volto, with their name, and their picture and description when they have them
```
````

````{grid-item}
```{image} /_static/screens/profile-view-aurora.png
:alt: A user's Profile in Plone Aurora, with their name, and their picture and description when they have them
```
````

`````

### A group

`````{grid} 1 1 2 2
:gutter: 2

````{grid-item}
```{image} /_static/screens/group-view-volto.png
:alt: A group's page in Volto, listing its members with a search
```
````

````{grid-item}
```{image} /_static/screens/group-view-aurora.png
:alt: A group's page in Plone Aurora, listing its members with a search
```
````

`````

### The sign-in block

`````{grid} 1 1 2 2
:gutter: 2

````{grid-item}
```{image} /_static/screens/sign-in-block-volto.png
:alt: The sign-in block in Volto, welcoming the signed-in user with a summary of their account
```
````

````{grid-item}
```{image} /_static/screens/sign-in-block-aurora.png
:alt: The sign-in block in Plone Aurora, welcoming the signed-in user with a summary of their account
```
````

`````

## Related

- {doc}`frontend`—what the Volto add-on renders each page with
- {doc}`aurora`—what the Aurora add-on renders each page with
- {doc}`/concepts/frontends`—why there are two add-ons, and what they share
