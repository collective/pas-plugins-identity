---
myst:
  html_meta:
    "description": "Multi-provider external authentication for Plone, built on authlib and joserfc."
    "property=og:description": "Multi-provider external authentication for Plone, built on authlib and joserfc."
    "property=og:title": "pas.plugins.identity"
    "keywords": "Plone, authentication, OAuth, OpenID Connect, OIDC, authlib, single sign-on"
---

# pas.plugins.identity

Multi-provider external authentication for Plone, built on [authlib](https://authlib.org/) and [joserfc](https://jose.authlib.org/).

```{warning}
**Alpha software.**
Endpoints, registry keys, and the driver contract may change without a migration path until 1.0.0.
Read {doc}`reference/stability` for what is settled and what is not.
```

One canonical Plone user id maps to many external identities for the same person.
GitHub, Google, any OpenID Connect provider, another Plone site, or an emailed magic link.
You get that mapping without running a separate identity broker, and the package never guesses it.

## A backend add-on, and a frontend add-on of your choice

A working site needs the backend add-on and one frontend add-on: the one for
the frontend the site runs, Volto or Plone Aurora.

| Package | Is | Gives you |
|---|---|---|
| `pas.plugins.identity` | A Plone backend add-on | The PAS plugins, the identity store, the providers control panel, the audit log, the REST API, and optionally the authorization server. |
| `@plone-collective/volto-identity` | A Volto frontend add-on | The login page, the callback route, the sign-in methods page, the provider form, and the control panels a person actually clicks. |
| `@plone-collective/aurora-identity` | A Plone Aurora frontend add-on | The login page, the callback route, the sign-in methods page, the email confirmation and profile pages, the applications page, and the consent screen. |
| `@plone-collective/identity-core` | What both frontend add-ons share | Installed with either of them, never on its own. |

They are versioned and released together, and neither half is useful alone:
the backend publishes the endpoints and the frontend is what calls them.
Install {doc}`the backend </how-to-guides/install/backend>` first, then the
add-on for your frontend: {doc}`Volto </how-to-guides/install/frontend>` or
{doc}`Plone Aurora </how-to-guides/install/aurora>`.
{doc}`concepts/frontends` explains what differs between them.

A React frontend is not optional today: Classic UI sign-in is not supported yet.

```{image} /_static/screens/login-card.png
:alt: A sign-in card headed "Choose how you would like to sign in", offering a GitHub button above a "Sign in with a password" button
:align: center
:width: 360px
```

That page builds itself from the providers you configured. A provider you have
not switched on is not on it, and the password form stays unless you turn it
off—so adding the first provider does not take away the way in you already had.

## Start here

New to the package? Read {doc}`concepts/mental-model` first.
It names the six things this package deals with, shows what a sign-in actually does, and points you at the right quadrant for your role.

Then, by what you came to do:

- **Run something today**—{doc}`tutorials/federation-demo` starts two Plone sites in Docker and signs in to one against the other.
- **Set it up for real**—{doc}`/how-to-guides/install/backend`, then the add-on for {doc}`Volto </how-to-guides/install/frontend>` or {doc}`Plone Aurora </how-to-guides/install/aurora>`, then a recipe from {doc}`how-to-guides/providers/index`.
- **Write Python against it**—{doc}`reference/python-api` is the one import path, and the only one to write against.
- **Something is broken**—{doc}`/how-to-guides/operate/troubleshoot` is organized by symptom.

```{important}
Building an add-on or a policy package on top of this?
Import from `pas.plugins.identity.api` and nothing else.

    from pas.plugins.identity import api

    api.IProfileEnricher            # register against
    api.IdentityLinked              # subscribe to
    api.UserProfile                 # type hint, adapt
    api.profile.get_current()       # do

The module a name is implemented in under `core` or `server` is not where it is published, and it moves without notice.
See {doc}`reference/python-api`.
```

`````{grid} 1 1 2 2
:gutter: 3

````{grid-item-card} 🚀 Tutorials
:link: tutorials/index
:link-type: doc

Learn by doing.
Run two Plone sites and sign in to one against the other.
````

````{grid-item-card} 🧭 How-to guides
:link: how-to-guides/index
:link-type: doc

Install the package and its Volto or Aurora add-on, configure a provider, troubleshoot a failure, migrate from another add-on, write your own driver.
````

````{grid-item-card} 📖 Reference
:link: reference/index
:link-type: doc

Endpoints, settings, the provider form, what each frontend add-on registers, events, claims, permissions, and the drivers that ship with the package.
````

````{grid-item-card} 💡 Concepts
:link: concepts/index
:link-type: doc

The mental model, the threat model, and why the design works the way it does.
````

````{grid-item-card} 🎨 Storybook
:link: https://collective.github.io/pas-plugins-identity/storybook/

Every component the Volto add-on and the shared core ship, rendered with
their props. Built from this repository and published beside these pages.
````
`````

## The two layers

The package installs as a core, with one optional layer beside it.

`pas.plugins.identity`
:   Sign in with one or more external providers, link and unlink identities, an audit log of authentication events, and a control panel.
    Users and groups are content: installing the add-on adds a `UserProfile` and a `UserGroup` content type, each with a workflow, a dedicated catalog, and PAS plugins that serve user properties, user enumeration, and group membership from that catalog.
    See {doc}`concepts/users-as-content` and {doc}`concepts/profiles-and-groups`.

`pas.plugins.identity[server]`
:   An OAuth 2.1 and OpenID Connect authorization server, so a Plone site can be the provider that other applications sign in against.
    See {doc}`reference/claims`.

Core never imports from the server layer, and CI enforces that boundary rather than leaving it to discipline.
So depending on `pas.plugins.identity` with no extras is a configuration that is tested rather than assumed.

There is a third extra, `[sql]`, which is not a layer.
It adds one audit sink that writes to a relational database, and installs no profile.
See {doc}`reference/audit-log`.

Read {doc}`concepts/layers` for what each layer buys you and what it costs.

## What you need

| | |
|---|---|
| Plone | 6.2 |
| Python | 3.12, 3.13, or 3.14 |
| Frontend | Volto 19.8.0 or later, developed against 19.8.3; or Plone Aurora, developed against 1.0.0-alpha.16 |

Sign-in requires one of the two React frontends, Volto or Plone Aurora.
Classic UI is not supported for sign-in yet; support for it is intended.
See {doc}`reference/stability`.

```{seealso}
Report a security vulnerability privately, using the instructions in [SECURITY.md](https://github.com/collective/pas-plugins-identity/blob/main/SECURITY.md).
For the properties the test suite enforces, see {doc}`reference/security-guarantees`.
For the reasoning behind each guarantee, see {doc}`concepts/threat-model`.
```

```{toctree}
:maxdepth: 2
:hidden: true

tutorials/index
how-to-guides/index
reference/index
concepts/index
```

```{toctree}
:caption: Appendices
:maxdepth: 2
:hidden: true

contributing
glossary
genindex
```
