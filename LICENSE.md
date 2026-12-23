# License

This repository holds two packages, released separately under two different
licenses. Neither covers the other, and which one applies to a file follows
from where the file lives.

| Path | Package | License |
| --- | --- | --- |
| [`packages/pas-plugins-identity/`](./packages/pas-plugins-identity/) | `pas.plugins.identity` | GPL-2.0-only |
| [`packages/volto-identity/`](./packages/volto-identity/) | `@plone-collective/volto-identity` | MIT |

The full texts are
[`packages/pas-plugins-identity/LICENSE.GPL`](./packages/pas-plugins-identity/LICENSE.GPL),
with the copyright notice in
[`packages/pas-plugins-identity/LICENSE.md`](./packages/pas-plugins-identity/LICENSE.md),
and [`packages/volto-identity/LICENSE`](./packages/volto-identity/LICENSE).

The apps that develop them follow the package they install:
[`backend/`](./backend/), the Plone app and federation demo, is GPL-2.0-only,
and [`volto/`](./volto/), the Volto app, is MIT. Neither is published.

The documentation in [`docs/`](./docs/) describes both packages and is
published alongside them.

`volto/core` is not part of this repository. It is a `mrs.developer`
checkout of [Volto](https://github.com/plone/volto), which carries its own
license.
