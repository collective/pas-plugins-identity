---
myst:
  html_meta:
    "description": "Add the volto-identity add-on to a Volto project so users can sign in."
    "property=og:description": "Add the volto-identity add-on to a Volto project so users can sign in."
    "property=og:title": "Install the Volto add-on"
---

(how-to-install-the-frontend)=

# Install the Volto add-on

Add `@plone-collective/volto-identity` to a Volto project.
For a Plone Aurora project, see {doc}`aurora` instead.

Without it the backend is installed and nobody can sign in: every sign-in route this package uses is registered by the frontend add-on.

Do {doc}`/how-to-guides/install/backend` first.

## Requirements

| | |
|---|---|
| Volto | 19.8.0 or later, developed against 19.8.3 |
| React | 18 |
| Also needs | `react-redux` 8, `react-router-dom` 5, `@plone/components` |

## Add the add-on

A [cookieplone](https://github.com/plone/cookieplone) project has an add-on
package of its own under `packages/`, and that package is where a
project's add-ons are declared. Volto loads it from `volto.config.js`, and
everything it names comes with it—so `volto.config.js` is not edited here.

1. Edit `packages/<your-addon>/package.json`, naming
   `@plone-collective/volto-identity` in **both** keys:

   ```json
   {
     "addons": [
       "@plone-collective/volto-identity"
     ],
     "dependencies": {
       "@plone-collective/volto-identity": "*"
     }
   }
   ```

   The two do different jobs, and one without the other fails quietly.
   `dependencies` is what fetches the package. `addons` is what Volto reads to
   register it—an add-on only in `dependencies` is installed and never loaded,
   so its routes and components simply do not exist.

2. Install:

   ```shell
   make frontend-install
   ```

   Or from the frontend directory:

   ```shell
   cd frontend && make install
   ```

3. Start:

   ```shell
   make frontend-start
   ```

   Or:

   ```shell
   cd frontend && make start
   ```

## Verify

Open `/login` on the frontend.
The page lists the providers the backend has configured and enabled, and no others.

```{image} /_static/screens/login-page-options.png
:alt: A login page listing the configured providers, with a link to sign in with a password instead
```


If the page is Volto's own username-and-password form instead, the add-on is not
registered. Check that it is in the `addons` key of your add-on's `package.json`,
not only in `dependencies`, and re-run `make frontend-install`.

If the page loads but lists no providers, the backend has none enabled yet: see {doc}`/how-to-guides/providers/index`.

## Hide the Plone login form

The add-on hides Volto's built-in username-and-password form by default, so `/login` offers only the configured providers.

To show it as well—useful while migrating, when local accounts still need a way in—set the environment variable on the frontend process:

```shell
RAZZLE_IDENTITY_SHOW_PLONE_LOGIN=true
```

Two things to know about it:

- It is read at **run** time, not baked in at build time, so you can change it without rebuilding.
- `RAZZLE_` is the only prefix Volto carries through to the browser, which is why the name has it.

The equivalent setting, if you would rather set it in code, is `config.settings.identity.showPloneLogin`. The environment variable wins over it.

Volto's own login form stays reachable at `/fallback_login` whether or not you set this.

## Show a sole provider's button

When one provider is shown and neither the magic link nor the password form is offered, `/login` starts that provider's sign-in straight away. There is nothing to choose, so the page does not ask.

To show the provider's button instead, set the environment variable on the frontend process:

```shell
RAZZLE_IDENTITY_REDIRECT_TO_SOLE_PROVIDER=false
```

It is read at **run** time, like the variable above. The equivalent setting is `config.settings.identity.redirectToSoleProvider`, and the environment variable wins over it.

With the redirect on, `/login?choose=1` still shows the button, and so does `/login` for a visitor who arrived already signed in. See {ref}`reference-frontend-sole-provider`.

## What the add-on registers

These pages, among others; {doc}`/reference/pages` lists every one:

| Path | What it is |
|---|---|
| `/login` and `/**/login` | The provider list, replacing Volto's login |
| `/login-identity` | The callback providers redirect back to |
| `/fallback_login` | Volto's own login form, kept reachable |
| `/identity/sign-in-methods` | Manage your own sign-in methods |
| `/identity/first-login` | The gate a new account passes through once |
| `/identity/complete-profile` | Where the profile gate holds a user whose profile is missing fields |
| `/oauth-consent` | The consent screen, `server` layer |
| `/identity/applications` | Applications using your data, `server` layer |
| `/controlpanel/identity-providers` | The provider control panel |
| `/controlpanel/identity-clients` | The client control panel, `server` layer |
| `/controlpanel/users/:userid/account` | One user's sign-in methods, for administrators |
| `/**/manage-members` | A group's members, below the group |

It also registers views for the `UserProfile` and `UserGroup` content types, a `provider_icon` widget, reducers, and a menu entry.

The full surface is in {doc}`/reference/frontend`.

## Next steps

1. {doc}`/how-to-guides/providers/index`—add your first provider.
2. {doc}`/reference/frontend`—routes, environment variables, and what you can override.
3. {doc}`/how-to-guides/operate/troubleshoot`—if `/login` does not show what you expect.
