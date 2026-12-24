---
myst:
  html_meta:
    "description": "The routes, settings, and components the volto-identity add-on registers."
    "property=og:description": "The routes, settings, and components the volto-identity add-on registers."
    "property=og:title": "Volto add-on"
---

(reference-frontend)=

# Volto add-on

Everything `@plone-collective/volto-identity` adds to a Volto project.

<!-- source: packages/volto-identity/src/config/ -->

## The package

| | |
|---|---|
| Name | `@plone-collective/volto-identity` |
| Requires Volto | 19.8.0 or later |
| Developed against Volto | 19.8.3 |
| Peer dependencies | React 18, `react-redux` ^8.1.2, `react-router-dom` ^5.2.0, `@plone/components` ^4.2.1 |
| Optional peer dependencies | `react-aria-components` |

`peerDependencies` does not name `@plone/volto` itself. The Volto version above
is what the monorepo builds against (`volto/mrs.developer.json`).

<!-- source: packages/volto-identity/razzle.extend.js -->

The package ships a `razzle.extend.js`. In the browser build, it resolves every
`react-aria-components` import in the package from the directory of
`@plone/components`, so both use the same copy even when the project's install
holds two. The server build leaves `react-aria-components` external, so it
already loads one copy.

Installing it is {doc}`/how-to-guides/install/frontend`.

```{note}
Every component in this package has a story. **[Browse them in Storybook](https://collective.github.io/pas-plugins-identity/storybook/)**
to see a widget or a view rendered, with its props, without running a site.
Storybook is built from this repository and published beside these pages.
```

## Routes

<!-- source: packages/volto-identity/src/config/routes.ts -->

Each page's path, in Volto and in Aurora, is in {doc}`pages`. The constants are
exported from `config/paths`, and from `config/routes` as before.

<!-- source: packages/volto-identity/src/config/paths.ts -->

| Page | Path | Constant | Component | Layer |
|---|---|---|---|---|
| `login` | `/login`, `/**/login` | `LOGIN_PATH` | `Login` | core |
| `fallbackLogin` | `/fallback_login` | `FALLBACK_LOGIN_PATH` | Volto's own `Login` | core |
| `callback` | `/login-identity` | `CALLBACK_PATH` | `Callback` | core |
| `signInMethods` | `/identity/sign-in-methods` | `SIGN_IN_METHODS_PATH` | `Identities` | core |
| `confirmEmail` | `/identity/confirm-email` | `CONFIRM_EMAIL_PATH` | `ConfirmEmail` | core |
| `completeProfile` | `/identity/complete-profile` | `COMPLETE_PROFILE_PATH` | `CompleteProfile` | core |
| `firstLogin` | `/identity/first-login` | `FIRST_LOGIN_PATH` | `FirstLogin` | core |
| `loginHandoff` | `/identity/login-handoff` | `HANDOFF_PATH` | `Handoff` | core |
| `providers` | `/controlpanel/identity-providers` | `CONTROLPANEL_PATH` | `ProvidersControlPanel` | core |
| `providersSettings` | `/controlpanel/identity-providers/settings` | `PROVIDERS_SETTINGS_PATH` | `ProvidersControlPanel` | core |
| `providerAdd` | `/controlpanel/identity-providers/add` | `PROVIDER_ADD_PATH` | `ProvidersControlPanel` | core |
| `providerEdit` | `/controlpanel/identity-providers/:providerId/edit` | `PROVIDER_EDIT_PATH` | `ProvidersControlPanel` | core |
| `userAccount` | `/controlpanel/users/:userid/account` | `USER_ACCOUNT_PATH` | `UserAccount` | core |
| `manageMembers` | `/**/manage-members` | `MANAGE_MEMBERS_PATH` | `ManageMembers` | core |
| `oauthConsent` | `/oauth-consent` | `CONSENT_PATH` | `Consent` | server |
| `applications` | `/identity/applications` | `APPLICATIONS_PATH` | `Applications` | server |
| `clients` | `/controlpanel/identity-clients` | `CLIENTS_CONTROLPANEL_PATH` | `ClientsControlPanel` | server |

`/identity` and everything below it is in `nonContentRoutes`, so Volto fetches
no content for those pages.

The paths the account pages had up to `1.0.0a18`—`/identities`, `/applications`,
`/confirm-email`, `/first-login` and `/login-handoff`—redirect to their new
paths, keeping the query string, through `LegacyRedirect`. The redirects go
away in the first beta release.

<!-- source: packages/volto-identity/src/components/LegacyRedirect/LegacyRedirect.tsx -->

`/login-identity` matches the `callback_url` registry default, which is what
makes the callback work with no configuration. See {doc}`settings`.

`/fallback_login` keeps Volto's own username-and-password form reachable whether
or not it is shown on `/login`.

`ProfileGate` holds a user whose profile is incomplete. It sends them to
`/identity/confirm-email` when the profile waits only on an address
confirmation, and to `/identity/complete-profile` otherwise. That page names the
missing fields, under the labels `missing_titles` gives them, and links to the
profile's edit form and to `/logout`. The gate keeps the user there on every
other page, so that link is their way to sign out. See {doc}`profiles-and-groups`.

<!-- source: packages/identity-core/src/helpers/profileGate.ts, packages/volto-identity/src/components/ProfileGate/ProfileGate.tsx, packages/volto-identity/src/components/CompleteProfile/CompleteProfile.tsx -->

`/**/manage-members` is below a group's own URL, as Volto's `/sharing` is below
an item's, and is in `nonContentRoutes` so Volto loads the group beneath it.
It changes members through endpoints that already exist:

| Change | Request |
|---|---|
| Add people and groups | `PATCH @groups/<id>` with `{"users": {"<id>": true}}`, through Volto's `updateGroup` |
| Remove a person | `PATCH @groups/<id>` with `{"users": {"<id>": false}}` |
| Remove a nested group | `PATCH` on that group's own content, with its `group_ids` minus this group |
| Find people to add | `@users?search=`, through Volto's `listUsers` |
| Find groups to add | `@groups?query=`, through Volto's `listGroups` |

`PATCH @groups/<id>` removes only what PlonePAS lists as the group's members,
and that list holds userids, so it cannot take a nested group out.

## Environment variables

<!-- source: packages/volto-identity/src/helpers/showPloneLogin.ts -->
<!-- source: packages/volto-identity/src/helpers/redirectToSoleProvider.ts -->

| Variable | Overrides | Default | Read at |
|---|---|---|---|
| `RAZZLE_IDENTITY_SHOW_PLONE_LOGIN` | `showPloneLogin` | off | **run** time |
| `RAZZLE_IDENTITY_REDIRECT_TO_SOLE_PROVIDER` | `redirectToSoleProvider` | on | **run** time |

Both are read through Volto's `runtimeConfig`, not baked in at build time, so
they can be changed without rebuilding. `RAZZLE_` is the only prefix Volto
carries through to the browser.

## Settings

<!-- source: packages/volto-identity/src/config/settings.ts -->
<!-- source: packages/volto-identity/src/types/settings.ts -->
<!-- source: packages/volto-identity/src/helpers/avatar.ts -->
<!-- source: packages/identity-core/src/helpers/avatar.ts -->

Every setting the add-on reads is under `config.settings.identity`, typed as
`IdentitySettings`.

| Key | Default | What it does |
|---|---|---|
| `showPloneLogin` | `false` | Show Volto's username-and-password form on `/login` as well as the providers. |
| `redirectToSoleProvider` | `true` | Start the sign-in straight away when the only way in on `/login` is one provider. See {ref}`reference-frontend-sole-provider`. |
| `avatarColors` | the shipped palette of ten colours | The colours a user's initials are drawn on when they have no portrait. |

Each environment variable above overrides its setting at run time.

A user's colour is picked from their userid, modulo the number of colours, so
a palette of a different length moves most users to another colour. An empty
list means the shipped palette.

The shipped palette was chosen for contrast against the white initials. A
palette you configure is **not checked**, so its contrast is yours to verify.

The add-on sets these defaults under anything already there. Change them in
your project's own configuration, which runs after the add-on's:

```js
config.settings.identity = {
  ...config.settings.identity,
  avatarColors: ['#0b3d91', '#7a1f5c', '#1e5631'],
};
```

`showPloneLogin` was `config.settings.identityShowPloneLogin` up to `1.0.0a6`.
That key is no longer read.

(reference-frontend-sole-provider)=

## The sole-provider redirect

<!-- source: packages/volto-identity/src/components/Login/Login.tsx -->
<!-- source: packages/identity-core/src/components/Login/LoginForm.tsx -->
<!-- source: packages/volto-identity/src/components/Callback/Callback.tsx -->

When the only way in on `/login` is one provider—no magic link and no password
form—the page starts that provider's sign-in without showing its button. It
shows the button instead in these cases:

| Case | What it prevents |
|---|---|
| `redirectToSoleProvider` is off | Nothing: the site chose the button |
| The visitor arrived already signed in | A provider with a session of its own signing them straight back in as the same account, and back to `/login` |
| The query string carries `choose`, as in `/login?choose=1` | Nothing: the visitor asked for the options |

A start that fails shows its error over the button rather than starting again.

`/login-identity` links to `/login?choose=1` when it reports a failure, so a
sign-in the provider refused does not go straight back to that provider.

(reference-frontend-handoff)=

## Handing the token to a local application

<!-- source: packages/identity-core/src/helpers/handoff.ts -->
<!-- source: packages/volto-identity/src/components/Login/Login.tsx -->
<!-- source: packages/volto-identity/src/components/Handoff/Handoff.tsx -->
<!-- source: packages/identity-core/src/components/Handoff/HandoffPanel.tsx -->

A command-line tool on the person's own computer can ask the login page for a
token. The contract is the one `volto-authomatic` defines, so one client works
against both add-ons.

| Step | Value |
|---|---|
| The tool opens | `/login?return_url=<loopback URL>&state=<state>` |
| After sign-in | `/identity/login-handoff` asks the person to allow or deny it |
| On Allow | The browser posts `token` and `state` to the loopback URL, as `application/x-www-form-urlencoded` |
| On Deny | Nothing is sent, and the person goes to the site root |

A `return_url` is a loopback URL when all of these hold:

| Part | Must be |
|---|---|
| Scheme | `http` |
| Host | `127.0.0.1`, `[::1]` or `localhost` |
| Port | Present |
| User name and password | Absent |

| Request | What happens |
|---|---|
| A loopback `return_url` with one non-empty `state` | Kept until the consent page |
| A loopback `return_url` without a `state`, with an empty one, or with two | Refused: the sign-in goes on, and lands on the site root |
| Two `return_url` values | Refused, as above |
| Any other absolute `return_url` | Not a handoff; lands on the site root |
| Visitor already signed in | Sent to `/identity/login-handoff` straight away |

The token is the browser's own session token, the one
`plone.restapi`'s `@login-renew` accepts. With the JWT plugin's `store_tokens` on, renewing it
deletes the token it replaces, which signs the browser out. `store_tokens` is
off by default.

The pending request is kept in the `identity_handoff` cookie for 30 minutes,
across a provider redirect, an emailed magic link and the profile gate. It
never reaches the backend. Any other visit to `/login` forgets it, except
`/login?choose=1`.

`/identity/login-handoff` is not one of the profile gate's exempt paths.

## Expansion on content requests

The add-on adds one entry to `config.settings.apiExpanders`.

| Entry | What it does |
|---|---|
| `{ match: '', GET_CONTENT: ['my-profile'] }` | Asks for the caller's profile state with every content request, so the profile gate needs no request of its own. |

Registered for every path, and sent for anonymous visitors too—an entry cannot
be marked authenticated-only.
The backend answers an anonymous caller with no component at all.
See {doc}`endpoints`.

## Blocks

<!-- source: packages/volto-identity/src/config/blocks.ts -->
<!-- source: packages/volto-identity/src/components/Blocks/SignIn/schema.ts -->
<!-- source: packages/volto-identity/src/components/Welcome/Welcome.tsx -->
<!-- source: @plone/volto src/components/manage/BlockChooser/BlockChooser.jsx -->

| Block | `@type` | Page block chooser | Grid block chooser |
|---|---|---|---|
| Sign-in | `identitySignIn` | No, `restricted: true` | Yes |

A grid's block chooser offers the blocks named in the grid's `allowedBlocks`
and does not read `restricted`. The add-on adds the block to that list, and to
the grid's own `blocksConfig` when the grid has one. A project offers it on the
page as well by lifting the restriction in its own configuration:

```js
config.blocks.blocksConfig.identitySignIn.restricted = false;
```

To a visitor who is not signed in, the block shows the login card `/login`
shows: the same heading, description strip and sign-in options. It sets no
page title, and it never goes straight to a sole provider. After signing in,
the visitor comes back to the page the block is on.

To somebody signed in, it shows a welcome message and a summary. The sidebar
switches each line off:

| Field | Default | Shows |
|---|---|---|
| `greeting` | `Hello {fullname}!`, translated | The welcome message, as plain text. `{username}` is the name the user signs in with, `{fullname}` their full name. |
| `showProfile` | on | A link to the user's Profile, when they have one |
| `showEmail` | on | Their preferred address, and whether it is verified |
| `showProvider` | on | The provider of the newest successful `authenticated` audit event |
| `showLastLogin` | on | When the `authenticated` event before that one happened |
| `previewAnonymous` | off | While editing only: the sign-in options instead of the welcome |

The summary reads `@user-account` about the signed-in user, which they may read
about themselves. The audit log records `authenticated` for a sign-in through a
provider or a magic link, and not for a password sign-in. After a password
sign-in, `showProvider` and `showLastLogin` describe the sign-ins before it.

The block renders in the browser only. The server renders it empty, so a cached
page never carries somebody's welcome.

## Views

| Registration | Content type |
|---|---|
| `config.views.contentTypesViews` | `UserProfile` |
| `config.views.contentTypesViews` | `UserGroup` |

Each is a title and a body, because neither type has rich text.

The `UserGroup` view lists the group's members ten at a time, with a search
that narrows them. It pages with Volto's own `Pagination`, and the search and
the page are kept in the URL as `?q=` and `?page=`, counted from 1.
A caller whose `can_manage` is true also gets a link to `manage-members`.

## Widgets

<!-- source: packages/volto-identity/src/config/widgets.ts -->

| Name | Used for |
|---|---|
| `provider_icon` | The SVG icon field on the provider form. Shows the driver's default icon until one is uploaded. A file just chosen is previewed as an image, which runs none of its scripts, until the form is saved. |
| `identity_string_list` | An ordered list of strings, edited as a table. A Profile's email addresses use it. The dialog renders the widget of the list's value type. |
| `identity_object_list` | An ordered list of objects an item schema describes, edited as a table. The `columns` prop picks the fields shown; without it every field is a column. |

The backend decides which widget a field uses, through
`directives.widget(..., frontendOptions={"widget": ...})`, and Volto looks the
name up here. The frontend composes what it is served rather than describing it.
Asking for a list widget is {doc}`/how-to-guides/extend/edit-a-list-as-a-table`.

### The list widgets

<!-- source: packages/volto-identity/src/components/Widgets/OrderedListTable/OrderedListTable.tsx -->
<!-- source: packages/volto-identity/src/components/Widgets/OrderedStringListWidget/OrderedStringListWidget.tsx -->
<!-- source: packages/volto-identity/src/components/Widgets/OrderedObjectListWidget/OrderedObjectListWidget.tsx -->
<!-- source: packages/identity-core/src/helpers/orderedList.ts -->

| Action | What it does |
|---|---|
| Drag a row by its handle | Moves the entry. From the keyboard, focus the handle, press {kbd}`Enter`, and choose a drop position with the arrow keys. The moves are announced in the site's language |
| {guilabel}`Edit` | Opens the entry in a dialog built from the item schema. The button's accessible name includes the entry, as in "Edit GitHub" |
| {guilabel}`Delete` | Asks, then removes the entry it asked about, even if the list changed while the question was open |
| The button beside the label | Opens an empty dialog, seeded with the item schema's defaults |

Every action changes the field's value only. Nothing is stored until the form is
saved.

| Prop | Widget | Set by | What it does |
|---|---|---|---|
| `items` | `identity_string_list` | `plone.restapi`, from the field's `value_type` | The one field in the dialog, and the column header |
| `uniqueItems` | `identity_string_list` | `plone.restapi`, `true` for a `Tuple`, a `Set`, and a `List` of `Choice` | Refuses an entry already on the list, compared trimmed, and without regard to case for an `Email` value type |
| `schemaName` | `identity_object_list` | `widgetProps` | Names a registered `schema` utility that builds the item schema. Wins over `schema` |
| `schema` | `identity_object_list` | A form schema built in the frontend | The item schema, or a function returning it. Ignored when it has no `fieldsets` |
| `columns` | `identity_object_list` | `widgetProps` | The item schema's fields shown as columns, in order. Every field when absent |
| `isDisabled` | Both | Volto's form | Removes the handles and disables every action |

| Widget | Value |
|---|---|
| `identity_string_list` | A list of strings, in order, each trimmed. An empty entry is left out |
| `identity_object_list` | A list of objects, in order. Any change gives an `@id` to each entry without one, as Volto's `object_list` does |

A cell shows a choice by its label, a list as its entries joined by commas, and
an object—such as a link picked in the object browser—by its `title`, or its
`@id` without one.

## Shadowed components

Three Volto components are shadowed, because Volto has no extension point for
what each needs.

<!-- source: packages/volto-identity/src/customizations/ -->

| Shadowed | Why |
|---|---|
| `manage/Toolbar/Toolbar.jsx` | to reach the personal tools panel |
| `manage/Toolbar/PersonalTools/PersonalTools.tsx` | to drop the avatar block and the `toolbar-user-menu` pluggable |
| `manage/Controlpanels/Users/RenderUsers.tsx` | to link a user row to their account page |

A shadowed file here is a docstring and a re-export; the component itself lives
under `components/`. That keeps the shadow small enough to re-check against a new
Volto release.

## Slots

<!-- source: packages/volto-identity/src/components/Views/BelowTitleSlot.tsx -->

Three slots reach a profile page and a group page.

| Slot | Renders | Rendered by |
|---|---|---|
| `aboveContent` | Above the view | Volto's own `View` |
| `belowTitle` | Under the heading, above the description | `BelowTitleSlot` |
| `belowContent` | Below the view | Volto's own `View` |

The two outer slots come with registering a view in
`config.views.contentTypesViews`. `belowTitle` is rendered by each view itself.
Registering into any of them is {doc}`/how-to-guides/extend/extend-a-profile-page`.

## Personal tools

<!-- source: packages/pas-plugins-identity/src/pas/plugins/identity/profiles/core/actions.xml -->
<!-- source: packages/pas-plugins-identity/src/pas/plugins/identity/server/profiles/default/actions.xml -->

The toolbar's personal tools menu lists the backend's `personal_tools` actions.
The add-on registers no menu entry in the frontend.

| Action | Entry | Leads to | Offered when |
|---|---|---|---|
| `profile` | Profile | `/personal-information` | signed in, without a Profile |
| `identity_profile` | Profile | The user's Profile | signed in, with a Profile |
| `preferences` | Preferences | The preferences panel | signed in |
| `identities` | Sign-in methods | `/identity/sign-in-methods` | signed in |
| `applications` | Applications | `/identity/applications` | signed in, `server` layer |
| `plone_setup` | Site Setup | `/controlpanel` | the user has Plone Site Setup: Overview |

`profile`, `preferences` and `plone_setup` share their ids with the
`personal_tools` actions `plone.volto` declares since 6.2.2. Its `profile` is
offered to every member; after any profile import, this package puts back its
own condition on `profile`, so a member with a Profile is offered one entry
named Profile whichever package imported its actions last.

<!-- source: packages/pas-plugins-identity/src/pas/plugins/identity/core/subscribers/personal_tools.py -->

## Other registrations

Reducers and `appExtras`.

## Related

- [Storybook](https://collective.github.io/pas-plugins-identity/storybook/)—every component, rendered
- {doc}`pages`—every page at its path in both frontends, side by side
- {doc}`endpoints`—the REST services these routes call
- {doc}`stability`—what may change between alpha releases
- {doc}`/how-to-guides/install/frontend`—installing it
- {doc}`/how-to-guides/extend/edit-a-list-as-a-table`—asking for a list widget from a field
