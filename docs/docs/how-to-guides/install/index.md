---
myst:
  html_meta:
    "description": "Install the pas.plugins.identity backend and its Volto or Plone Aurora add-on, and upgrade an existing site."
    "property=og:description": "Install the pas.plugins.identity backend and its Volto or Plone Aurora add-on, and upgrade an existing site."
    "property=og:title": "Install and upgrade"
---

# Install and upgrade

Get the package running on a site, and keep it current.

| Guide | Does |
|---|---|
| {doc}`backend` | Installs the Python package and applies its profile |
| {doc}`authentication-only` | Installs sign-in alone, keeping users in Plone's own user folder |
| {doc}`frontend` | Adds the Volto add-on to a Volto project |
| {doc}`aurora` | Adds the Aurora add-on to a Plone Aurora project |
| {doc}`upgrade` | Moves an existing site to a new release |

Install the backend first, then the add-on for the frontend your site runs:
one of the two, not both. Then add a provider: see
{doc}`/how-to-guides/providers/index`.

## Related

- {doc}`/reference/install-profiles`—what each profile installs
- {doc}`/reference/stability`—what a release may change
- {doc}`/concepts/frontends`—what the two frontend add-ons share, and where they differ

```{toctree}
:maxdepth: 1
:hidden: true

backend
authentication-only
frontend
aurora
upgrade
```
