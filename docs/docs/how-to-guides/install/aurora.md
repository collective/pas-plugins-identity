---
myst:
  html_meta:
    "description": "Add the aurora-identity add-on to a Plone Aurora project so users can sign in."
    "property=og:description": "Add the aurora-identity add-on to a Plone Aurora project so users can sign in."
    "property=og:title": "Install the Aurora add-on"
    "keywords": "Plone, pas.plugins.identity, Plone Aurora, aurora-identity, install"
---

(how-to-install-the-aurora-add-on)=

# Install the Aurora add-on

Add `@plone-collective/aurora-identity` to a Plone Aurora project.
For a Volto project, see {doc}`frontend` instead.

Without it the backend is installed and nobody can sign in: the login page that
offers the providers, and the route they send the browser back to, are the
add-on's.

Do {doc}`/how-to-guides/install/backend` first.

## Requirements

| | |
|---|---|
| Plone Aurora | Developed against 1.0.0-alpha.38 |
| React | 19 |
| Also needs | `@plone/components`, `@plone/icons`, `@plone/layout`, `@plone/quanta`, `@plone/react-router`, `@plone/registry`, `react-router`, `react-aria-components`, `i18next`, `react-i18next`, all of which an Aurora app has |

<!-- packages/aurora-identity/package.json, aurora/pnpm-workspace.yaml -->

The add-on brings `@plone-collective/identity-core`, the part it shares with the
Volto add-on, as a dependency of its own.

## Add the add-on

A Plone Aurora project made with [cookieplone](https://github.com/plone/cookieplone)
registers its add-ons in its add-on package's `registry.config.ts`.

1. Edit `packages/<your-addon>/package.json`, naming the add-on as a
   dependency:

   ```json
   {
     "dependencies": {
       "@plone-collective/aurora-identity": "*"
     }
   }
   ```

2. Register it in `packages/<your-addon>/registry.config.ts`, after Aurora's
   own add-ons:

   ```ts
   import { addons } from '@plone/aurora/registry.config';

   addons.push('<your-addon>');
   addons.push('@plone-collective/aurora-identity');

   export { addons };
   ```

   The order matters. The add-on gives Aurora's `/login` route its own page, so
   it has to be configured after `@plone/cmsui`, which registers that route.
   Aurora's list comes first when the add-on is pushed onto it.

3. Install and start the project as you usually do, for example:

   ```shell
   make install
   make start
   ```

<!-- aurora/registry.config.ts, packages/aurora-identity/index.ts -->

Aurora also reads add-ons from the `addons` key of a `package.json`. See
[Register an add-on](https://github.com/plone/aurora/blob/main/docs/how-to-guides/register-an-add-on.md)
in Aurora's documentation.

## Apply the backend's `aurora` profile

The backend's user menu links into the frontend, and the two frontends keep
the account pages at different paths: Volto under `/identity`, Aurora under
`/@@identity`, beside the CMS UI's `@@personal-information`. The links are
Volto's unless the site applies the `pas.plugins.identity:aurora` profile.

Name it in your policy package's `metadata.xml`, after the add-on:

```xml
<metadata>
  <version>1000</version>
  <dependencies>
    <dependency>profile-pas.plugins.identity:default</dependency>
    <dependency>profile-pas.plugins.identity:aurora</dependency>
  </dependencies>
</metadata>
```

It is not offered in the add-ons control panel. On a running site, apply it
from `portal_setup` in the Management Interface, under **Import**.
See {ref}`reference-install-profiles-aurora`.

<!-- packages/pas-plugins-identity/src/pas/plugins/identity/profiles.zcml, packages/pas-plugins-identity/src/pas/plugins/identity/core/frontend.py -->

## Verify

Open `/login` on the frontend.
The page lists the providers the backend has configured and enabled, inside
Aurora's own login frame.

```{image} /_static/screens/aurora-login-page.png
:alt: Plone Aurora's login page, headed "Sign in to Plone site", offering a Dex button inside Aurora's frame
```

If the page is Aurora's own password form, with no providers, the add-on is not
registered, or it was configured before `@plone/cmsui`. The build then warns
that no route renders Aurora's login page.

When one provider is the only way in, `/login` starts its sign-in straight
away; open `/login?choose=1` to see the page. If the page lists no providers, the backend
has none enabled yet: see {doc}`/how-to-guides/providers/index`.

## Show the Plone login form, or a sole provider's button

The add-on reads two settings when the login page is served, so they need no
rebuild. Set them in the environment of the Aurora server process:

```shell
IDENTITY_SHOW_PLONE_LOGIN=true
IDENTITY_REDIRECT_TO_SOLE_PROVIDER=false
```

The first offers Plone's password form beside the providers. The second shows a
sole provider's button instead of starting its sign-in at once.

They are the Volto add-on's two settings without its `RAZZLE_` prefix, with the
same defaults. `config.settings.identity.showPloneLogin` and
`config.settings.identity.redirectToSoleProvider` set them in code, and the
environment variable wins. See {ref}`reference-aurora-settings`.

## In front of an authorization server

A site running the `server` layer needs no reverse proxy rule for the
authorization server's endpoints: the add-on passes them on to the backend
itself. Set the consent page, `server_consent_url`, to `/@@oauth-consent` at
the site's address. See {doc}`/concepts/frontends`.

## What the add-on registers

See {doc}`/reference/aurora` for every route, slot, and setting.

## Related

- {doc}`/concepts/frontends`—what the two frontend add-ons share, and where they differ
- {doc}`/reference/aurora`—the routes, slots and settings this add-on registers
- {doc}`/how-to-guides/providers/index`—add the first provider
