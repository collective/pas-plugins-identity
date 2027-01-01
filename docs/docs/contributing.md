---
myst:
  html_meta:
    "description": "How to set up a development checkout of pas.plugins.identity, and what a change has to satisfy before it lands."
    "property=og:description": "How to set up a development checkout of pas.plugins.identity, and what a change has to satisfy before it lands."
    "property=og:title": "Contributing"
    "keywords": "Plone, pas.plugins.identity, contributing, development, tests"
---

(contributing)=

# Contributing

Everything in this page is run from a checkout. If you only want to *use* the
package, {doc}`/how-to-guides/install/backend` is the page you want instead.

If you are a coding agent, read
[`AGENTS.md`](https://github.com/collective/pas-plugins-identity/blob/main/AGENTS.md)
in the repository root. It covers the same ground more tersely, and adds the
traps that are only discoverable by hitting them.

## The repository holds both halves

<!-- source: repository.toml, README.md -->

The packages live in `packages/`. Each app that develops them has a folder of
its own beside it, and is never released.

| Directory | Holds | Released as |
|---|---|---|
| `packages/pas-plugins-identity/` | The Plone add-on `pas.plugins.identity`, and its test suite | PyPI, GPL-2.0-only |
| `packages/identity-core/` | `@plone-collective/identity-core`, what the two frontend add-ons share | npm, MIT |
| `packages/volto-identity/` | The Volto add-on `@plone-collective/volto-identity`, and its Storybook stories | npm, MIT |
| `packages/aurora-identity/` | The Plone Aurora add-on `@plone-collective/aurora-identity` | npm, MIT |
| `backend/` | The backend app: a Plone that installs the add-on, and `identitydemo`, the demo stack's own package | — |
| `volto/` | The Volto app: Volto with the Volto add-on, its acceptance tests, and Storybook | — |
| `aurora/` | The Aurora app: Plone Aurora with the Aurora add-on, and its acceptance tests | — |
| `docs/` | These pages, and the screenshot harness that illustrates them | — |

They are one repository on purpose. A change to a REST API payload and the
change to the component that reads it are one commit, and a reference page
cannot drift from the source it documents because both are in the same
checkout.

`repository.toml` declares the packages and the apps, and the release reads it.
One virtual environment, `.venv` at the root, serves the backend app, the
add-on and the documentation.

## Set up a checkout

### What you need

- An operating system meeting [Plone's prerequisites](https://6.docs.plone.org/install/create-project-cookieplone.html#prerequisites-for-installation)
- [uv](https://6.docs.plone.org/install/create-project-cookieplone.html#uv)
- [nvm](https://6.docs.plone.org/install/create-project-cookieplone.html#nvm), and Node.js 24
- [Make](https://6.docs.plone.org/install/create-project-cookieplone.html#make)
- [Git](https://6.docs.plone.org/install/create-project-cookieplone.html#git)
- [Docker](https://docs.docker.com/get-started/get-docker/), for the stacks and for `pytest -m docker`

### Install

```shell
git clone git@github.com:collective/pas-plugins-identity.git
cd pas-plugins-identity
make install
```

That installs the backend and the Volto app. `make backend-install` and
`make volto-install` do one each, and `make aurora-install` installs the Aurora
app, which `make install` leaves out.

### Run it

```shell
make backend-create-site   # first run only
make backend-start         # http://localhost:8080/
```

Then, in a second shell:

```shell
make volto-start           # http://localhost:3000/
```

To run Plone Aurora instead of Volto, install its app once and start it in
place of `make volto-start`. It uses port 3000 as well, so stop the other
first:

```shell
make aurora-install
make aurora-start          # http://localhost:3000/
```

To see the whole package working at once instead, run the two-site federation
in Docker: {doc}`tutorials/federation-demo`.

(contributing-both-frontends)=

### Testing both frontends

<!-- Ports: volto/Makefile and aurora/Makefile; cookies: Volto's
helpers/AuthToken and @plone/react-router; redirect URIs:
profiles/initial/registry/ and packages/pas-plugins-identity/tests/_resources/dex/config.yaml;
switches: volto-identity/src/helpers/showPloneLogin.ts and
aurora-identity/lib/settings.ts -->

Both frontends talk to the same backend, at `http://localhost:8080/Plone`, and
both use the callback path `/login-identity`. Switching between them needs no
reinstall: both apps install the shared `packages/identity-core`, and each app
corrects for the `node_modules` the other one linked there.

One at a time, each takes port 3000:

```shell
make volto-start           # Volto
make aurora-start          # or Aurora, once the other is stopped
```

Side by side, Aurora needs a port Volto does not use. Volto's development
server takes two: the site on 3000, and its `webpack` assets on 3001. So run
Aurora on 3002, from `aurora/`:

```shell
pnpm start --port 3002
```

The two sessions do not collide: Volto keeps its session in the `auth_token`
cookie and Aurora in cookies of its own.

What works where:

| Way in | On port 3000 | On any other port |
|---|---|---|
| A provider: the `initial` profile's GitHub and Google, or the Dex of the acceptance tests | Works | Refused by the provider, whose registered redirect URI is `http://localhost:3000/login-identity` |
| The password form | Works, when switched on | Works, when switched on |

The password form is off by default, and a site with no provider shows it
anyway. To switch it on, set `RAZZLE_IDENTITY_SHOW_PLONE_LOGIN=true` for
Volto, or `IDENTITY_SHOW_PLONE_LOGIN=true` for Aurora, before starting the
frontend.

With a single provider, `/login` goes straight to it. Open `/login?choose=1`
to see the options instead.

(contributing-aurora-acceptance)=

### Signing in to Aurora end to end

The Aurora app has Playwright tests that sign in through a real Dex and
through a magic link, then manage the sign-in methods, the applications and the
consent screen.
They need three services, each started in its own shell from `aurora/`:

```shell
make acceptance-backend-start   # the backend's acceptance server, port 55001
make acceptance-dex-start       # Dex, with the backend's test configuration
make acceptance-frontend-start  # a production build of Aurora, port 3000
```

The acceptance server is the add-on's own
`pas.plugins.identity.testing.ACCEPTANCE_TESTING` layer. Its
`collective.MockMailHost` keeps every message the site sends instead of
sending it, and the magic-link test reads the link back through the server's
Robot Framework remote library.

Then register Dex on the site and run the tests:

```shell
make acceptance-provider
make acceptance-test
```

## What a change has to satisfy

Run these before opening a pull request. CI runs the same ones.

| Command | Checks |
|---|---|
| `make check` | `make format` then `make lint`, for the backend and the Volto app |
| `make test` | `make backend-test` and `make volto-test` |
| `make check-imports`, from `backend/` | That core never imports the `[server]` layer |
| `make aurora-lint`, `make aurora-test`, `make aurora-build` | The Aurora add-on, once `make aurora-install` has run |
| `make acceptance-test`, from `aurora/` | A real sign-in to Aurora, through Dex and through a magic link. See {ref}`contributing-aurora-acceptance` |
| `make docs-build` | The documentation, with warnings as errors |
| `make -C docs vale` | Prose style. **Errors must be zero**; warnings are advisory |

### Formatting and linting

| App | Tool | Does | Configured in |
|---|---|---|---|
| `backend` | Ruff | Formats Python, sorts imports | `packages/pas-plugins-identity/pyproject.toml`, which `backend/pyproject.toml` extends |
| `backend` | `zpretty` | Formats XML and ZCML | — |
| `backend` | Pyroma | Checks package metadata | — |
| `backend` | check-python-versions | Checks the declared Python versions | — |
| `volto` | ESLint | Lints JavaScript and TypeScript | `volto/.eslintrc.js`, and each package's `.eslintrc.js` |
| `volto` | prettier | Formats JavaScript and TypeScript | `.prettierrc` |
| `volto` | Stylelint | Formats CSS, Less and Sass | `volto/.stylelintrc` |
| `aurora` | ESLint, prettier, Stylelint, `tsc` | The same, for the Aurora add-on | `aurora/eslint.config.mjs`, `aurora/.prettierrc`, `aurora/.stylelintrc` |

Each runs from `backend/`, `volto/` or `aurora/` on its own as well. The ESLint
rule that keeps Volto and Aurora out of the shared core is in
`packages/identity-core/.eslintrc.js`.

```{important}
Run `make format` **before** staging. A formatter that rewrites a file after
you have staged it leaves the staged and working copies disagreeing, and the
commit carries whichever half you were not looking at.
```

### The layer boundary is a contract

`make check-imports` runs [import-linter](https://import-linter.readthedocs.io/)
contracts asserting that core never imports the optional server layer. It is
not part of `make lint`, so run it yourself when you touch either layer.

A soft import counts: import-linter reads function bodies, so moving an import
inside a function does not get past it. That is deliberate—see
{doc}`concepts/layers`.

## Conventions

### Changelog

Every change carries a [towncrier](https://towncrier.readthedocs.io/) news
fragment. There are five scopes, and a change adds one to each it touches:

| Scope | Folder | Heading in `CHANGELOG.md` |
|---|---|---|
| Repository, the apps and the documentation | `news/` | Project |
| `pas.plugins.identity` | `packages/pas-plugins-identity/news/` | `pas.plugins.identity` |
| `@plone-collective/volto-identity` | `packages/volto-identity/news/` | `@plone-collective/volto-identity` |
| `@plone-collective/identity-core` | `packages/identity-core/news/` | `@plone-collective/identity-core` |
| `@plone-collective/aurora-identity` | `packages/aurora-identity/news/` | `@plone-collective/aurora-identity` |

`uvx --prerelease=allow repoplone changelog check` says which scopes a change
touches and which of them still lack a fragment.

Name it `<issue>.<type>` when an issue exists, `+<slug>.<type>` when none does.
The types are `breaking`, `feature`, `bugfix`, `documentation`, `internal` and
`tests`. Write it in the past tense, for somebody reading the changelog rather
than the diff, and end with your GitHub handle.

### Tests

A bugfix carries a test that fails without it. Verify that by removing the fix
and watching the test go red—a regression test nobody has seen fail is a
regression test that may be asserting nothing.

The backend suite uses `pytest-plone`. Tests needing Docker are marked
`docker` and skipped without it.

### Documentation

`docs/STYLE.md` is the house style, and it is short. The parts that catch
people out:

- **The code is the source of truth.** Cite the file a fact came from in an
  HTML comment under the heading it supports.
- **No "should" language.** Either it does, or you have not run it—and then
  say that.
- Reference pages are tables. Rationale belongs in `concepts/`.
- Diagrams are Mermaid, never images. Screenshots are captured by the harness
  in `docs/screenshots/`, never by hand.
- Every page ends with **Related** or **Next steps**.

## Translations

```shell
make i18n
```

Generates the translation files of the backend, the Volto add-on and the
shared core. The Aurora add-on's catalogues are generated from the core's, by
`pnpm i18n` in `aurora/`, and are never edited by hand.

## Releasing

<!-- source: repository.toml, .github/workflows/release.yml -->

Every package is released by one command, from a clean checkout of `main`
with every gate above green.

```shell
uvx --prerelease=allow repoplone release a
```

The argument is the next version, either spelled out or as a segment—`a`,
`b`, `rc`, `major`, `minor`, `patch`, or `release` for the final one.
`uvx --prerelease=allow repoplone versions next` prints what each of them
resolves to, and `--dry-run` walks the steps without changing anything.

`repoplone` reads `repository.toml`, settles the version, writes it to every
package, builds the changelogs with towncrier, commits, tags, and opens a
GitHub release. It asks before it starts. It uploads nothing itself: every
package is published with trusted publishing (`mode = "trusted"`).

Publishing the GitHub release runs `.github/workflows/release.yml`. It reads
the packages from `repository.toml` at the release tag and builds all of them:
the Python package with `uv`, and each Node package with `pnpm`. A failed build
publishes nothing. Once every build has passed, a single job publishes the
Python package to PyPI, then the Node packages to npm, a package only after the
ones it depends on. That job is the only one that uses the `release`
environment, so a required reviewer approves a release once. Both registries
accept the upload through OpenID Connect from that environment, so no token is
stored anywhere.

Two things follow from that.

- **Each package needs a trusted publisher** on its registry, for this
  repository, `release.yml` and the `release` environment, before its first
  release.
- **A publish that failed can be retried** by running `release.yml` by hand,
  from `main`, with the release's tag. Versions already on a registry are
  skipped.

towncrier removes each fragment it has consumed, so the news folders come back
empty and the changelogs carry the entries.

## Reporting a security vulnerability

Not through the issue tracker. Follow
[SECURITY.md](https://github.com/collective/pas-plugins-identity/blob/main/SECURITY.md).

## Related

- {doc}`concepts/layers`—the boundary `make check-imports` enforces
- {doc}`reference/stability`—what may change before 1.0.0
- {doc}`/how-to-guides/extend/write-a-driver`—the most common thing to contribute
- {doc}`reference/driver-contract`—what a driver must implement
