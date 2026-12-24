---
myst:
  html_meta:
    "description": "Why the pas.plugins.identity frontend is split into a shared core and one add-on per frontend, for Volto and Plone Aurora."
    "property=og:description": "Why the pas.plugins.identity frontend is split into a shared core and one add-on per frontend, for Volto and Plone Aurora."
    "property=og:title": "About the two frontends"
    "keywords": "Plone, pas.plugins.identity, Volto, Plone Aurora, identity-core, frontend"
---

(concepts-frontends)=

# About the two frontends

Plone has two React frontends: Volto, and its successor, Plone Aurora.
They run different versions of React, route differently, and translate with different libraries.
A site runs one of them.
The sign-in it offers is the same either way, because the package ships one add-on for each, built on a shared core.

`@plone-collective/identity-core`
:   What both frontends share: the REST payload types, a table of every REST path, the table of every page, the helpers that need no framework, and the components both add-ons render, from the login form to a user's account panel.

`@plone-collective/volto-identity`
:   The Volto add-on.

`@plone-collective/aurora-identity`
:   The Plone Aurora add-on.

Both add-ons do the same things: sign-in, the account pages a signed-in user visits, the profile gate, the consent screen of an authorization server, the control panels, the sign-in block, and the views of a Profile and a group.

<!-- packages/identity-core/src/index.ts, packages/aurora-identity/index.ts -->

```{mermaid}
:config: {"flowchart": {"htmlLabels": false}}
flowchart TB
  core["identity-core<br/>types, endpoints, helpers,<br/>login components"]
  volto["volto-identity<br/>React 18, Redux, react-intl"]
  aurora["aurora-identity<br/>React 19, React Router, i18next"]
  backend["pas.plugins.identity<br/>REST API"]
  volto --> core
  aurora --> core
  volto -->|"through Volto's API proxy"| backend
  aurora -->|"from Aurora's server"| backend
```

## What the core may not import

The core imports no frontend framework.
Not Volto, not Aurora, not Redux, not a router, and not an i18n library.
React, `react-aria-components` and `@plone/components` are allowed, because both frontends have them.
An ESLint rule rejects anything else.

<!-- packages/identity-core/.eslintrc.js -->

A component still needs to translate a message, link to a page, and draw an icon, and each frontend does those differently.
So the core's components ask for them through `useIdentityUI()`, and each add-on wraps its pages in a provider that answers:

| Asked for | Volto's answer | Aurora's answer |
|---|---|---|
| Translating a message | `react-intl` | `i18next` |
| Linking within the site | Volto's router link | React Router's link |
| Icons | Volto's icons | Quanta's icons, from `@plone/icons` |
| The password-reset page | `/passwordreset` | `/reset-password` |
| The reader's language, for dates and plural forms | `react-intl`'s locale | i18next's language |

<!-- packages/identity-core/src/components/IdentityUI/IdentityUI.tsx, packages/volto-identity/src/components/IdentityUI/VoltoIdentityUI.tsx, packages/aurora-identity/components/IdentityUI/AuroraIdentityUI.tsx -->

Without a provider the components still render, in English, with plain links and plain icons.

## One set of translations

The core's messages are declared with `defineMessages`, and their translations live in the core's gettext catalogues.
Volto reads those catalogues as they are.
For Aurora, `pnpm i18n` in the harness writes them into the Aurora add-on's `locales/<lang>/common.json`, so a translation is made once and reaches both frontends.

<!-- packages/identity-core/locales/, packages/aurora-identity/scripts/i18n.mjs, packages/aurora-identity/lib/i18n.ts -->

## One look, two themes

The core's styles are plain CSS, since Aurora has no Sass compiler.
They read `--identity-*` custom properties, which the core defines with values that suit Volto.
The Aurora add-on redefines the ones a Quanta page shows the difference in: the accent, the state colours, the surfaces, and the width of a provider button.
A site restyles either frontend the same way, by redefining the properties.

<!-- packages/identity-core/src/styles.css, packages/aurora-identity/components/IdentityUI/AuroraIdentityUI.css -->

## Where Aurora's add-on calls the backend from

Volto's browser reaches the backend through Volto's API proxy, which rewrites every request into a virtual-host URL naming the site's public address.
Aurora's add-on calls the backend from Aurora's server, in the loaders and actions of its routes, so it builds that URL itself.
The backend builds the callback URL it gives a provider from that address, so the provider sends the visitor back to Aurora, not to the backend.

<!-- packages/aurora-identity/lib/backend.ts -->

Starting a sign-in sets the backend's flow cookie, and finishing it reads that cookie back.
The add-on passes it to the browser on the way out and back to the backend on the way in, and sends nothing else of the browser's.

The callback path is `/login-identity` in both frontends.
It is the redirect URI registered with every provider, so a site moving from Volto to Aurora keeps its provider registrations.

<!-- packages/aurora-identity/lib/paths.ts -->

## Why Aurora's login page is replaced

Aurora's own login page draws a password form and offers a slot inside it for other add-ons.
This package's ways in are forms of their own, and HTML does not allow a form inside a form.
Aurora's registry can add a route but not replace one, so the add-on keeps Aurora's `/login` route and changes the file it renders.
The page keeps Aurora's frame: the close link, the logo and hero slots, and the heading.
Inside it is the core's login form, the same one the Volto add-on shows.

<!-- packages/aurora-identity/lib/routes.ts, packages/aurora-identity/routes/login.tsx -->

If a later Aurora release moves its login page, the add-on leaves Aurora's page in place and warns while the site is built.

## Settings

Both add-ons have the same two login settings, with the same defaults.
Each reads them where its frontend reads settings at run time.

| Setting | Default | Volto | Aurora |
|---|---|---|---|
| Offer Plone's password form | Off | `RAZZLE_IDENTITY_SHOW_PLONE_LOGIN` | `IDENTITY_SHOW_PLONE_LOGIN` |
| Start a sole provider at once | On | `RAZZLE_IDENTITY_REDIRECT_TO_SOLE_PROVIDER` | `IDENTITY_REDIRECT_TO_SOLE_PROVIDER` |

<!-- packages/volto-identity/src/helpers/showPloneLogin.ts, packages/volto-identity/src/helpers/redirectToSoleProvider.ts, packages/aurora-identity/lib/settings.ts -->

The environment variable wins over `config.settings.identity` in both.
A login page visited with `?choose` shows the options, whatever the second setting says.

## Where Aurora's other pages go

The add-on's other pages are a user's account pages, like `@plone/cmsui`'s own `@@personal-preferences`, so they are added under `@plone/cmsui`'s layout, beside its personal pages.
That layout loads Quanta's stylesheet, which the pages need: Aurora's `IdentityUIProvider` lends the core Quanta's text field and tabs, and they are styled with Tailwind classes that only that stylesheet defines.
A page registered at the top of Aurora's route tree would render without it.
They follow that layout's convention too, at `@@` paths, under one prefix: `/@@identity/sign-in-methods`, `/@@identity/applications`.
Volto's are under `/identity`, without the `@@`, because Volto loads any path with an `@@` segment from the backend.
The backend's user menu points at Volto's paths unless the site applies its `aurora` profile, which switches every entry to Aurora's.
They are signed-in pages: a visitor without a session is sent to `/login`.
The site's header still leads to them, from the user's tools.
The CMS UI shows its toolbar only to a user who can edit, so for everybody else the pages start with a link back to the site.

<!-- packages/aurora-identity/lib/routes.ts, packages/aurora-identity/lib/paths.ts, packages/aurora-identity/routes/identities.tsx, packages/aurora-identity/components/IdentityUI/AuroraIdentityUI.tsx, packages/aurora-identity/components/BackToSite/BackToSite.tsx, packages/pas-plugins-identity/src/pas/plugins/identity/core/frontend.py -->

```{image} /_static/screens/aurora-identities-page.png
:alt: The sign-in methods page in Plone Aurora, inside the CMS UI's frame with its toolbar, listing the linked Dex identity beside a tab for email addresses
```

## The profile gate

While a signed-in user's profile is missing required fields, both add-ons hold them until it is complete, then send them on to where they were going.
They decide it with the same function in the core, and send the user to the same page: complete-profile, which names the missing fields and links to the edit form.
A profile waiting only on an address confirmation goes to the confirm-email page instead, since the edit form cannot give one.

The page explains the hold rather than a message over the edit form, because Aurora's edit form belongs to `@plone/cmsui`, where the add-on cannot say anything.
Volto used to redirect to the edit form with a toast; it sends the user to the page now, so both frontends hold a user the same way.

The two differ in how they learn the profile's state.
Volto asks for it as an expansion of the content request it makes anyway.
Aurora's content request expands a fixed list an add-on cannot add to, so the profile costs one more request, on every page a signed-in user opens.

The gate runs on every page that has the site's header, from the header's tools.
The add-on's own pages are in the CMS UI's frame, without that header, so it does not run there.
A user who completes the profile through the edit form is let go on the profile's own page, which the form saves to.

<!-- packages/aurora-identity/lib/gate.ts, packages/aurora-identity/slots/ProfileGate.tsx, packages/aurora-identity/config/server.ts, packages/volto-identity/src/components/ProfileGate/ProfileGate.tsx -->

## The applications page

The applications a user has authorized are listed by `@oauth-grants`, which only the `[server]` layer publishes.
Both add-ons offer the page only where that layer is installed, and they learn it differently.
Volto lists the backend's `personal_tools` actions, and the layer's profile adds the `applications` action, so the entry comes with the layer.
Aurora has no such menu, so it asks the endpoint from its server, and keeps the answer for five minutes per backend, since whether a site runs the authorization server does not change from one page to the next.
`IDENTITY_FEATURE_TTL`, in seconds, sets how long; the acceptance tests set it to 0.

<!-- packages/aurora-identity/lib/features.ts, packages/pas-plugins-identity/src/pas/plugins/identity/server/profiles/default/actions.xml -->

## In front of an authorization server

A site running the `[server]` layer is an OpenID Connect provider, and its endpoints, `@@oauth-authorize` and its siblings, are browser views on the backend rather than REST services.
In front of Volto, a reverse proxy sends them to the backend by a rule written for them: {doc}`federation`.
Aurora serves them itself, by passing each request on to the backend, for two reasons:

- **The issuer is the site's public address**, which is Aurora's, so a relying party asks Aurora for the discovery document, the keys, the tokens and the user's claims.
  Passing them on works without the proxy rule.
- **The authorization endpoint has to know who the browser is.**
  The backend recognises the user there by a bearer token, or by Volto's `auth_token` cookie.
  Aurora keeps its session in a cookie of its own, which the backend cannot read, so Aurora sends the session's token as a bearer token, on that endpoint only.

A signed-out visitor reaching the authorization endpoint is sent to Plone's login challenge, which Aurora answers with its own login page, keeping the authorization request to come back to.
The consent screen is `/oauth-consent` in Volto and `/@@oauth-consent` in Aurora: set `server_consent_url` to the frontend's, at the site's address.

<!-- packages/aurora-identity/lib/oauth.ts, packages/aurora-identity/routes/oauth-consent.tsx, packages/aurora-identity/routes/require-login.ts -->

Every request Aurora passes on also goes through Aurora's own request handling first, which fetches the site root's content for it.

## The same pages in both

A site moving from Volto to Aurora loses no page.
Every page one add-on has, the other has too, and a test in each add-on enforces it: the core lists the pages, the blocks, the content types given a view and the widgets, and each add-on fails its tests when one of them has no registration there.
A page differs between the two in its path, which follows each frontend's convention, and in details each frontend draws its own way, such as a toast in Volto where Aurora puts a status line on the page.
The paths are in {doc}`/reference/pages`, with the two frontends' pages side by side; the details are in {doc}`/reference/aurora`.

<!-- packages/identity-core/src/helpers/pages.ts, packages/identity-core/src/constants/registrations.ts -->

The rule covers pages, not routes.
Aurora has routes that draw nothing, because it does on its server what a Volto deployment does in the browser or at the web server: starting a sign-in, and passing the authorization server's endpoints on to the backend.

The core and the Aurora add-on are published to npm with the other packages, from the first release after 1.0.0a18.

## Related

- {doc}`/how-to-guides/install/frontend` and {doc}`/how-to-guides/install/aurora`—install the add-on for your frontend
- {doc}`/reference/pages`—every page at its path in both frontends
- {doc}`/reference/frontend` and {doc}`/reference/aurora`—what each add-on registers
- {doc}`mental-model`
- {doc}`layers`
- {doc}`../contributing`
