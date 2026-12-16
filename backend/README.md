# pas-plugins-identity: backend app

The `backend` app of this repository: the Plone environment [`pas.plugins.identity`](../packages/pas-plugins-identity/) is developed, tested and documented in, and `identitydemo`, the federation demo.
It is not published.

`mx.ini` installs this app and the add-on, from `../packages/pas-plugins-identity`, into the virtual environment at the root of the repository, `.venv`.
The documentation in `../docs` builds with that environment too.

## Development

From the root of the repository:

```shell
make backend-install
make backend-create-site
make backend-start
```

`make create-site` creates the Plone site `Plone` with `pas.plugins.identity:default` and the `initial` profile, a developer's quick start.

In this folder:

| Command | Does |
|---|---|
| `make test` | The add-on's tests that need no container, from `../packages/pas-plugins-identity/tests` |
| `make test-docker` | The tests that drive real containers. They need the demo image: `make demo-image-build` |
| `make test-coverage` | The add-on's tests, with the coverage floor of its `pyproject.toml` |
| `make lint`, `make format` | Ruff, pyroma, check-python-versions and zpretty, on the add-on and this app |
| `make check-imports` | The add-on's core/server layer boundary, in a throwaway virtual environment |
| `make check-clean-install` | The add-on imports from an install with no extras |
| `make check-pragmas` | Every coverage pragma of the add-on carries a reason |
| `make install-docs` | The requirements of `../docs`, in the same virtual environment |
| `make acceptance-backend-start` | The acceptance server of the Volto app's tests, on port 55001 |

The container images build from the root of the repository, so they can copy the add-on next to this app:

```shell
docker build . -f backend/Dockerfile
```

| Image | Dockerfile | Holds |
|---|---|---|
| `backend` | `Dockerfile` | The add-on alone. Never this app |
| `backend-acceptance` | `Dockerfile.acceptance` | The add-on with its `test` and `server` extras, for the Volto app's acceptance tests |
| `demo` | `Dockerfile.demo` | The add-on and this app: the federation demo |

## The federation demo

Two Plone sites, one of them acting as the OAuth server for the other.

**`identitydemo` is never published.** It carries a client secret and a user password as literals in `settings.py`, both of which are in a public git repository and therefore worthless as secrets.
Both GenericSetup profiles refuse to install unless `IDENTITY_DEMO` is set in the environment.

### Why it is not part of the add-on

The wheel of `pas.plugins.identity` ships `src/pas` and nothing else.
Keeping the demo in this app is what stops `pip install pas.plugins.identity` from carrying example content, fixed credentials and a pair of profiles that should never appear in a real site's `portal_setup`.

The production image, from `Dockerfile`, installs the add-on alone, not through `mx.ini`, because `mx.ini` installs this app.
The demo is installed at each of the places that want it: `make install`, through `mx.ini`, and `Dockerfile.demo`.

The distribution name matches the import package exactly.
`plone.autoinclude` derives a module name from the distribution, so `identity-demo` would have it looking for `identity_demo` and failing Zope startup.

### The two profiles

| Profile | Site | What it does |
|---|---|---|
| `identitydemo:idp` | A, `id.localhost` | Applies the add-on and the `server` layer; registers the `demo-rp` client and the demo user. |
| `identitydemo:rp` | B, `plone.localhost` | Applies the add-on; registers an `oidc-generic` provider pointed at A's issuer. |

One package and one container image, run twice under different `APPLY_PROFILES`.
The two sites differ in configuration, not in code.
B's users are Profiles, filed in its own container, as on every site that installs the add-on.

### Running it

From the root of the repository, `make demo-stack-start` starts both sites in a browser, with Volto in front of each.

The headless stack the container tests drive is in `../packages/pas-plugins-identity/tests/federation`:

```shell
make demo-image-build
IDENTITY_DEMO=1 docker compose -f ../packages/pas-plugins-identity/tests/federation/docker-compose.yml up
```

The issuer is published in A's discovery document, so A has to be reachable under the same URL from the browser and from B's container.
That is what the `extra_hosts` entry on `rp` is for; it is also the first thing to check when the flow half works.
