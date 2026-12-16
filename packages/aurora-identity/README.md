# @plone-collective/aurora-identity

The [Plone Aurora](https://github.com/plone/aurora) add-on for
[`pas.plugins.identity`](https://pypi.org/project/pas.plugins.identity/):
multi-provider external authentication for Plone, with identity linking.

It gives an Aurora site the login page that offers the configured providers,
the routes that start and finish a sign-in with one of them, and, for a
signed-in user, the sign-in methods page, the email confirmation page, the
profile gate, the applications page and the consent screen of an authorization
server.

📖 **[Documentation](https://collective.github.io/pas-plugins-identity/)**

## Requirements

- A Plone backend with `pas.plugins.identity` installed. The add-on renders what
  the backend serves, and does nothing without it.
- Plone Aurora. The add-on is developed against 1.0.0-alpha.16.

## Install

Add the add-on to your add-on package's `dependencies`, then register it in its
`registry.config.ts`, after Aurora's own add-ons:

```ts
import { addons } from '@plone/aurora/registry.config';

addons.push('@plone-collective/aurora-identity');

export { addons };
```

The order matters: the add-on gives Aurora's `/login` route its own page, so
it has to be configured after `@plone/cmsui`, which registers that route.

See [Install the Aurora add-on](https://collective.github.io/pas-plugins-identity/how-to-guides/install/aurora.html)
for the settings, and
[the Aurora add-on reference](https://collective.github.io/pas-plugins-identity/reference/aurora.html)
for every route and slot it registers.

## Development

The add-on is developed in the
[pas-plugins-identity](https://github.com/collective/pas-plugins-identity)
repository, in the `aurora/` app, which runs Plone Aurora with it. From the
repository root:

```shell
make aurora-install
make aurora-start
```

See [Contributing](https://collective.github.io/pas-plugins-identity/contributing.html).

## License

MIT. See [LICENSE](./LICENSE).
