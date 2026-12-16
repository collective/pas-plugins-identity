---
myst:
  html_meta:
    "description": "Add, test, style, edit, and delete an identity provider from the Plone control panel."
    "property=og:description": "Add, test, style, edit, and delete an identity provider from the Plone control panel."
    "property=og:title": "Configure a provider"
---

(how-to-configure-a-provider)=

# Configure a provider

Register an identity provider, test it, and remove it.

A provider is a configured instance of a driver. The driver knows how to talk to
a kind of service; the provider record holds this site's credentials for one
particular service. Two GitHub organizations are two providers sharing one
driver.

For a specific provider, {doc}`/how-to-guides/providers/index` has a recipe. This page is the
part every provider has in common.

## Add a provider

1. Open the **Identity providers** control panel.
2. Choose a driver. See {doc}`/reference/shipped-drivers` for what each one is.
3. Fill in the form and save.

```{image} /_static/screens/providers-control-panel.png
:alt: The Identity providers control panel, listing the configured providers
```


The form is generated from the driver's published schema, so a site that installs
a third-party driver gets that driver's form with no frontend change. Every field
is listed in {doc}`/reference/provider-form`.

## Enable a provider and show it on the login page

Two switches, answering different questions.

{guilabel}`Enabled`
: Whether the provider works at all. A disabled provider keeps its settings and
  its stored identities, and nobody can sign in or link through it.

{guilabel}`Show on the login screen`
: Whether the login page offers a button for it.

An enabled provider that is not shown is still usable. It stays linkable from a
user's own {guilabel}`Sign-in methods` page, and an account already linked to it
still signs in through it.

That is what a staff-only or invitation-only provider looks like: usable, and not
advertised to everybody who reaches the login form.

```{note}
A provider configured before this setting existed reads back as shown. Upgrading
a site does not take its login buttons away.
```

## Order the login buttons

<!-- The list is
     packages/volto-identity/src/components/ControlPanel/ProvidersTable.tsx,
     and the save is PATCH @identity-providers in
     packages/pas-plugins-identity/src/pas/plugins/identity/core/services/providers/patch.py. -->

The login page offers its buttons in the order of the provider list.

1. Open the **Identity providers** control panel.
2. Drag a provider's row by its handle to where it belongs.

The new order is saved as soon as the row is dropped. If the save fails, the row
goes back where it was and the panel says why.

To move a row from the keyboard, focus its handle, press {kbd}`Enter` to pick the
row up, move it with the arrow keys, and press {kbd}`Enter` again to drop it.
{kbd}`Escape` puts it back. A screen reader announces each step in the site's
language.

The {guilabel}`Login screen` column shows which providers the login page offers
at all.

## Test the connection

Use the **Test connection** action.

It fetches the provider's discovery document, or validates the static
configuration for drivers that have no discovery, and reports what it found. It
clears the discovery cache first, because a button that reports the answer from
twelve hours ago is worse than no button at all.

```{important}
**Test connection does not sign anybody in.** It tells you the issuer and the
network are right. It says nothing about the client secret, the redirect URI, or
the trust switches—those show up only in a real sign-in, in the audit log.
```

## Style the login button

The {guilabel}`Style` tab decides how the button is drawn. None of it changes
what the provider does.

{guilabel}`Icon`
: An SVG document, pasted as its source. Empty means no icon, and the button
  shows the title alone rather than a placeholder every provider shares.

{guilabel}`Background colour` and {guilabel}`Foreground colour`
: Hex values such as `#24292f`. Empty leaves the theme's own styling alone.

The icon is rendered *inside* the page rather than as an image, which is what
lets a single-colour icon take the button's own text colour.

```{warning}
Sanitizing happens on save, not on render. An icon that was refused was never
stored, and an icon that was accepted is the version the site serves—not the
version you pasted. Check the button after saving.
```

See {doc}`/concepts/threat-model` for what the sanitizer removes and why.

## Map claims onto profile fields

<!-- source: packages/pas-plugins-identity/src/pas/plugins/identity/core/utils/propertymap.py -->

The **Mapping** tab's property map carries one value from the provider's answer
to one field on the person's profile, on every login.

1. Open the provider and go to **Mapping**.
2. Add a row. Type the **claim path** on the left—`name`, `blog`, or a dotted
   path such as `address.formatted` to read into an object the provider sent.
3. Pick the **profile field** on the right. The picker offers every field of
   the site's user type and of the behaviors it enables. On the shipped type
   that is four:

| Field | Shown as |
|---|---|
| `fullname` | Full name |
| `description` | Biography |
| `home_page` | Home page |
| `location` | Location |

4. Save.

The claim path is text because only the provider knows what it publishes; the
target is a picker because a login writes only the fields it offers. A row
naming anything else is refused, with a 400 from the API and an error from
GenericSetup on import.

A behavior added to the user type is a target as soon as it is enabled. A claim
that already has the field's shape, such as a list of links for a list field,
is written as the provider sent it. The field validates the value first: a
value it refuses is logged and skipped, and the rest of the login goes on. A
profile that ships such a row enables the behavior before it declares the
provider.

```{note}
Two things a login writes are deliberately **not** in that list, and neither
needs a row. An address is appended to the profile's own list of addresses,
which a person arranges and this package never reorders. A portrait is fetched
from the provider's `picture_url` claim when `sync_portraits` is on.

A site upgraded from an earlier version may still have such rows. They never did
anything; the upgrade step for profile version 1004 removes them and logs each
one.
```

To write a field the map cannot reach—a list, or a value that has to be built
rather than copied—see {doc}`/how-to-guides/extend/write-a-profile-enricher`.

## Replace or keep the client secret

The control panel serializes a stored secret as a mask, never as its value.

- To **keep** the stored secret, save the form with the mask unchanged.
- To **replace** it, type the new one over the mask.

```{warning}
Do not clear the field to keep the existing secret. Blanking it sends an empty
string, which is a different instruction, and it destroys the stored secret.
```

A GenericSetup export carries the stored secret as its value, so an export of
your provider configuration **is** enough to rebuild a working site—and is
itself a credential. Read one before committing it anywhere.

Read {doc}`/concepts/secrets` for why secrets behave differently here than when
the site acts as an authorization server.

## Export providers

<!-- The actions are
     packages/volto-identity/src/components/ControlPanel/ProvidersControlPanel.tsx;
     the endpoints and their permission are
     packages/pas-plugins-identity/src/pas/plugins/identity/core/services/providers/get.py. -->

The **Identity providers** control panel downloads provider configuration as a
registry document a profile can ship.

- A row's **Export** action downloads that provider, as
  `pas.plugins.identity.providers.<id>.xml`.
- The toolbar's **Export every provider** action downloads all of them in one
  document, in their order, as `pas.plugins.identity.providers.xml`.

Both filenames are the ones a profile's `profiles/default/registry/` directory
files them under.

Exporting needs the `pas.plugins.identity: Export Identity Providers`
permission, which a default install grants to Manager alone. The panel offers
the actions to nobody else, including a role your site has given
`Manage portal` so that it can manage the providers.

### From the API

`GET @identity-providers/<id>/export` returns one provider as a registry
fragment, and `GET @identity-providers/@export` returns every provider as one
document. Each response names the file it belongs in.

```shell
curl -H 'Accept: application/json' -u admin:admin \
  http://localhost:8080/Plone/@identity-providers/github/export
```

```json
{
  "@id": "http://localhost:8080/Plone/@identity-providers/github/export",
  "provider": "github",
  "filename": "pas.plugins.identity.providers.github.xml",
  "xml": "<registry>\n  <records interface=\"...\" prefix=\"...\">..."
}
```

The fragment has two halves, and the split is not cosmetic:

- the provider's own fields arrive as one `<records interface= prefix=>` node,
  because they are declared on `IProviderRecords` and inherit their types from
  it;
- each driver setting arrives as its own `<record>` carrying a `<field type=>`,
  because a driver's settings belong to no interface—which of them exist comes
  from the driver at runtime—so a record without its own type cannot be imported
  into a site that has never seen the provider.

Exporting the whole registry instead does not work: `registry.xml` from
`runExportStep` carries records belonging to every other package, and importing
that document into a site fails on one of them.

```{warning}
The fragment carries the client secret as its stored value, exactly as a
GenericSetup export does. It is a credential. Read it before committing it
anywhere, and set the secret per environment instead if the repository is not
one you already trust with secrets.
```

## Delete a provider

Deleting a provider removes its configuration.

It does **not** delete the identities linked through it. Those are account data,
and a configuration change is not an instruction to lock people out. If you want
the identities gone as well, remove them first.

## Verify

A working provider has all four of these:

- it appears on `/login`, if you asked for it to be shown
- **Test connection** reports success
- a sign-in through it returns you signed in
- the audit log has an `authenticated` entry for it

If any of those fails, {doc}`/how-to-guides/operate/troubleshoot` is organized by exactly these
symptoms.

## Next steps

The decisions about what the provider is *allowed to mean* are separate guides,
because each is a real decision rather than a field to fill in:

- {doc}`/how-to-guides/accounts/link-accounts-by-email`—attaching a sign-in to an account that already exists
- {doc}`/how-to-guides/accounts/control-account-creation`—admitting only people who already have an account
- {doc}`/how-to-guides/accounts/map-provider-groups`—turning the provider's groups into local ones, and restricting sign-in
- {doc}`/how-to-guides/operate/enable-back-channel-logout`—so a sign-out at the provider ends the session here
