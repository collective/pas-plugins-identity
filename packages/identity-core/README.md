# @plone-collective/identity-core

What the Volto and Plone Aurora add-ons of
[`pas.plugins.identity`](https://pypi.org/project/pas.plugins.identity/) share:
the REST payload types, a table of every REST path, the helpers that need no
framework, and the components both frontends render, such as the login form,
the callback card and the sign-in methods list.

You do not install it yourself. It comes with the add-on for your frontend:

- [`@plone-collective/volto-identity`](https://www.npmjs.com/package/@plone-collective/volto-identity), for Volto
- [`@plone-collective/aurora-identity`](https://www.npmjs.com/package/@plone-collective/aurora-identity), for Plone Aurora

📖 **[Documentation](https://collective.github.io/pas-plugins-identity/)**, and
[About the two frontends](https://collective.github.io/pas-plugins-identity/concepts/frontends.html)
for why it exists.

## What it may not import

No frontend framework: not Volto, not Aurora, not Redux, not a router, and not
an i18n library. React, `react-aria-components` and `@plone/components` are
allowed, because both frontends have them. An ESLint rule, in this package's
`.eslintrc.js`, rejects anything else.

A component still needs to translate, link and draw icons. It asks for them
through `useIdentityUI()`, and each add-on wraps its pages in a provider that
answers.

## Development

The package is developed in the
[pas-plugins-identity](https://github.com/collective/pas-plugins-identity)
repository, where both the `volto/` and the `aurora/` apps install it. See
[Contributing](https://collective.github.io/pas-plugins-identity/contributing.html).

## License

MIT. See [LICENSE](./LICENSE).
