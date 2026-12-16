// The ESLint configuration of the Volto app in `volto/`, plus the boundary of
// this package. ESLint applies the globs of a configuration relative to its
// own file, so the boundary lives here, where `src/**` means this package's
// source and nothing else.
const base = require('../../volto/.eslintrc.js');

module.exports = {
  ...base,
  overrides: [
    ...(base.overrides || []),
    {
      // identity-core is shared by the Volto and the Aurora add-on, so it may
      // import neither frontend, nor anything only one of them provides.
      files: ['src/**'],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            patterns: [
              {
                group: [
                  '@plone/volto',
                  '@plone/volto/*',
                  '@plone/volto-*',
                  '@plone/aurora',
                  '@plone/aurora/*',
                  '@plone/react-router',
                  '@plone/registry',
                  '@plone/registry/*',
                  '@plone-collective/volto-identity',
                  '@plone-collective/volto-identity/*',
                  '@plone-collective/aurora-identity',
                  '@plone-collective/aurora-identity/*',
                  '**/volto-identity/**',
                  '**/aurora-identity/**',
                  'react',
                  'react/*',
                  'react-dom',
                  'react-dom/*',
                  'react-redux',
                  'react-intl',
                  'react-i18next',
                  'i18next',
                  'react-router',
                  'react-router-dom',
                  'semantic-ui-react',
                ],
                message:
                  'identity-core is framework-agnostic: adapt it in volto-identity or aurora-identity instead.',
              },
            ],
          },
        ],
      },
    },
  ],
};
