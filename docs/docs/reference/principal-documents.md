---
myst:
  html_meta:
    "description": "The JSON format pas.plugins.identity exports users, groups and identities as, and reads them back from."
    "property=og:description": "The JSON format pas.plugins.identity exports users, groups and identities as, and reads them back from."
    "property=og:title": "Principal documents"
    "keywords": "Plone, pas.plugins.identity, export, import, JSON, migration"
---

(reference-principal-documents)=

# Principal documents

A principal document is a single JSON file holding a site's users, groups and identity join.
`pas.plugins.identity.exportimport` writes one and reads one back.

For the commands that produce and consume it, see {doc}`/how-to-guides/operate/export-and-import-principals`.

## The document

```json
{
  "version": 1,
  "generator": "pas.plugins.identity",
  "created": "2026-08-30T18:04:11+00:00",
  "site": "plone",
  "groups": [
    {
      "group_id": "site-editors",
      "title": "Site Editors",
      "description": "",
      "group_ids": ["staff"],
      "container_group": ""
    }
  ],
  "users": [
    {
      "userid": "8f2c1e5b9a7d4c6e8f0a1b2c3d4e5f60",
      "login": "ericof",
      "fullname": "Érico Andrei",
      "emails": ["erico@plone.org"],
      "home_page": "",
      "description": "",
      "location": "Berlin",
      "fields": {
        "social_links": [
          {"id": "github", "title": "GitHub", "href": [{"@id": "https://github.com/ericof", "title": "GitHub"}]}
        ]
      },
      "group_ids": ["site-editors"],
      "identities": [
        {
          "provider": "github",
          "subject": "1234567",
          "created": "2026-01-04T09:12:00+00:00",
          "last_login": "2026-08-30T07:55:03+00:00",
          "groups": ["site-editors"],
          "claims": {"fullname": "Érico Andrei", "email": "erico@plone.org"}
        }
      ]
    }
  ]
}
```

| Key | Required | Meaning |
|---|---|---|
| `version` | yes | The format version, an integer. A document from a **later** version than the reader understands is refused rather than read optimistically: guessing at a newer format leaves a site with half its accounts. |
| `userid` | yes | Carried across **verbatim**. Every local role, ownership and sharing entry in the target site is written against it, so an import that minted new ids would produce a site full of content belonging to nobody. |
| `group_ids` | no | On a user, the groups they are in. On a group, the groups that group is nested inside. |
| `fields` | no | Users only. Every other field a property map may write: the site's own schema and its behaviors' fields, in the JSON shape `plone.restapi` serves and reads for each field. A field holding nothing is left out, and the key is absent when nothing is left. |
| `container_group` | no | Groups only. The group this one is *filed inside*, empty when it is not filed inside a group. Restored by moving the object, so a hierarchy survives a round trip rather than coming back flat. |
| `identities` | no | The `(provider, subject)` pairs that reach this account. Both are required on each entry; either alone identifies nobody. `created` and `last_login` may be `null`. |

## What a document never contains

| Never in a document | Instead |
|---|---|
| Passwords | There is no password field, in either direction. A hash kept by the password behavior stays in the site that holds it. A document gets copied to a laptop, attached to a ticket, and left in a bucket; the one thing it must never be is a way in. |
| Provider configuration | Client ids and secrets are not in the format at all, which is stronger than masking them. Configure the providers in the target site before anybody signs in. |
| Audit entries | The login history is the most sensitive thing this package stores and, on a site that opted in, includes IP addresses. Read it where it lives, under a permission. See {doc}`audit-log`. |

## Verified addresses

A verified address is not a flag. It is an identity under the `email` provider, keyed by the address, so that one lookup answers "has this site proved this mailbox belongs to this person?" and so that a magic link and a trusted provider write the same record.

An exported document therefore carries verification already, as `email` identities among the others, and a restore keeps it without anything being added.
`email` is exempt from the provider-name check for that reason: it is not a provider anybody configures.

A `pas.plugins.authomatic` dump carries something weaker: the provider's `email_verified` claim, which is an assertion rather than a fact this site established.
The converter puts it in the identity's `claims`, and a dump cannot grant itself trust.

Who decides is two questions, not one.

A site that already believes this provider at a login believes the same claim in a document, and needs to do nothing: `link` fires `IdentityLinked`, and the subscriber answers it the way it answers a login.

A site that does **not** believe the provider at a login may still want the addresses its old site had already collected.
That is a decision about the history being imported rather than about every future sign-in.
That is `trust_verified_emails`, asked for per run:

```shell
identity-importer etc/zope.conf plone var/authomatic.json --from-authomatic --trust-verified-emails
```

The flag changes nothing about the site's login policy, and nothing persists from it beyond the addresses recorded.
Only a literal `true` in the dump counts either way: a string `"true"` is truthy and is not a provider saying yes.
The flag means *believe what the dump claims*, never *call everything verified*.

## Reading order matters

The importer makes four passes, and the order is not incidental.

1. **Groups**, because a user's `group_ids` names them. Every group is created in the configured container, flat.
2. **Users**, each with the fields the Profile schema declares, then the fields under `fields`, written through each field's own interface.
3. **Containment**, filing each group named by a `container_group` inside it.
   It comes after step 1 because a parent may appear later in the list than its child, and each group is resolved by id at the moment it is moved, so the order within the pass does not matter either.
4. **Membership, then the identity join**, once every principal exists.
   A group's own `group_ids` can name a group that appears later in the same list, which is why this pass comes last.

## What is refused, and what is skipped

<!-- source: packages/pas-plugins-identity/src/pas/plugins/identity/exportimport/schema.py -->
<!-- source: packages/pas-plugins-identity/src/pas/plugins/identity/exportimport/importer.py -->

A refusal stops the whole run and writes nothing: a malformed document, a document from a newer version, a user with no `userid`, an identity missing its provider or its subject, or a site with no identity plugin.

A value of the wrong type is a malformed document, and the refusal names where it is, such as `users[3]['fullname'] is not text`:

| Key | Must be |
| --- | --- |
| `userid`, `group_id`, an identity's `provider` and `subject` | Text, not empty |
| `login`, `fullname`, `home_page`, `description`, `location`, a group's `title`, `description` and `container_group` | Text or `null` |
| `emails`, `group_ids`, a group's `global_roles`, an identity's `groups` | A list of text, or `null` |
| An identity's `claims` | An object, or `null` |
| A user's `fields` | An object, when present |

An identity naming a provider this site does not have is a refusal too, and it is the one worth knowing about.
The provider id is half of every identity key, so importing against a site that spells it differently produces a set of accounts no login will ever reach.
The message names what is missing, what is configured, and any name that differs only in case.
Pass `allow_unknown_providers` (`--allow-unknown-providers`) when you mean to import first and configure the providers afterwards; the identities are written either way, and the join starts working as soon as the name exists.

A skip drops one record and keeps going, because one bad row must not stop the other nine hundred:

| Skipped | Why |
| --- | --- |
| A user with no address | `emails` is required on a Profile and `email` is derived from it. Inventing one produces an account whose owner cannot be reached and cannot be told why. |
| A field under `fields` that this site's user type lacks, or one no property map may write | The importing site's user type decides what a Profile has. The rest of the user is imported. |
| A value under `fields` that its field refuses | Read back and validated the way the REST API reads it. The rest of the user is imported. |
| An identity already linked to somebody else | Two people cannot both be the same identity, and moving it quietly is one of them taking the other's account. |
| A new user or group whose id the container refuses, such as `../x`, `__init__` or `@@view` | The container's own check, asked before the write. |
| A role in `global_roles` that this site does not define | The group is imported with the roles the site has. Granted, an undefined role would be stored and do nothing. |
| A group filed inside a `container_group` that neither the document nor the site has | The group stays where it was created. |

Every skip is listed in the result, so a large import reports what did not land instead of raising on the first surprise.
A dry run reports the same refusals and the same skips as the run that writes, including an identity that two users in the same document both claim.

Membership naming a group the document does not carry is applied without that group: it is logged, and the group is not created.
A group nobody has stated the members and nesting of is a grant nobody decided on.

(reference-authomatic-dumps)=

## The `pas.plugins.authomatic` dump

A second, smaller format, read with `--from-authomatic`.
It exists so that migrating from that package is the ordinary import rather than a second code path.

```json
{
  "source": "pas.plugins.authomatic",
  "users": [
    {
      "userid": "8f2c1e5b9a7d4c6e8f0a1b2c3d4e5f60",
      "login": "ericof",
      "identities": [
        {"provider": "github", "subject": "1234567"},
        {"provider": "google", "subject": "109876543210"}
      ],
      "properties": {
        "name": "Érico Andrei",
        "email": "erico@plone.org",
        "link": "https://kitconcept.com",
        "location": "Berlin"
      }
    }
  ],
  "groups": [
    {"group_id": "site-editors", "title": "Site Editors", "members": ["8f2c1e5b9a7d4c6e8f0a1b2c3d4e5f60"]}
  ]
}
```

The `provider` in each identity is authomatic's provider *name*, which is the key under which that site configured it in `json_config`.
It becomes this package's provider *id*, and the two must match exactly or no migrated account is ever reached again.
The `subject` is the provider's own user id: for Google that is the `sub` claim, which is what this package's Google driver reads, so the join survives without translation.

`source` must be the string `pas.plugins.authomatic`.
It is checked rather than assumed: the two formats are close enough that reading one as the other half works, which is worse than failing.

`groups` is optional, and is not something `pas.plugins.authomatic` holds, because it keeps no groups at all.
It is in the format because a real migration is moving a site, and membership carried in the same file beats a second one.
Note that membership is on the group here and on the principal in a document; the conversion inverts it.

`properties` keys are mapped onto Profile fields by the **target site's property map** for the provider each user signed in with, read from `pas.plugins.identity.providers.<id>.propertymap`.
The map is the only thing that says what a dump's keys mean, because a dump carries the provider's own vocabulary and the provider decides it.

| Consulted | Supplies | When |
|---|---|---|
| The site's map for the user's provider | Whatever it names, for the four fields a document carries | Always, first |
| The converter's built-in map | `fullname`/`name`, `home_page`/`link`, `location`, `description` | Only for fields the site's map left unset |

A user with two identities gets both maps, in the order the dump lists them, and the first to answer for a field keeps it.

A key with no matching Profile field is dropped rather than carried, because an attribute nothing declares is invisible to every form and permission in the site.
That covers `picture`, `first_name` and `last_name`, and equally a site map naming `portrait` or `email`: {py:data}`~pas.plugins.identity.exportimport.schema.USER_FIELDS` is what a document carries, and the address has its own path.
A map naming a claim that resolves to a list or a mapping is skipped for the same reason—a document field is text.

```{warning}
**A provider with no record in the target site converts on the built-in map alone.**

That map knows the two vocabularies a dump can carry and nothing about the provider, so any field the provider names its own way is lost.
`identity-importer` counts those users and warns before importing, worst offender first.
Configure the providers first, and this does not arise.
```

### Where the values come from

`pas.plugins.authomatic` keeps two mappings on its plugin object:

| Attribute | Holds | Becomes |
|---|---|---|
| `_userid_by_identityinfo` | `(provider_name, provider_user_id)` → userid | `identities` |
| `_useridentities_by_userid` | userid → a `UserIdentities` object, one `UserIdentity` per provider plus a property sheet derived from each provider's `propertymap` | `properties` |

All four of its user-id factories produce an opaque string already stored against the identity, so preserving `userid` is correct whichever one the old site used.

### Writing the extraction

The dump is produced offline, against the old site, and this package ships no script for it.
The extraction has to run where `pas.plugins.authomatic` is installed, which is not here.
The shape is small enough to state completely:

```python
"""Extract a pas.plugins.authomatic dump.

    SITE_ID=Plone bin/zconsole run instance/etc/zope.conf extract.py > dump.json
"""
import json
import os
import sys

from zope.component.hooks import setSite

SITE_ID = os.environ.get("SITE_ID", "Plone")

site = app.unrestrictedTraverse(SITE_ID, None)
if site is None:
    sys.exit(f"No Plone site at {SITE_ID!r}")
setSite(site)

plugin = site.acl_users.get("authomatic")
if plugin is None:
    sys.exit(f"No authomatic plugin in {SITE_ID}/acl_users")

identities = {}
for (provider, subject), userid in plugin._userid_by_identityinfo.items():
    identities.setdefault(userid, []).append((provider, subject))

users = []
for userid, useridentities in plugin._useridentities_by_userid.items():
    properties = {}
    entries = []
    for provider, subject in identities.get(userid, []):
        raw = dict(useridentities._identities.get(provider) or {})
        raw.pop("credentials", None)      # a token, never a migration input
        nested = raw.pop("data", None) or {}
        entries.append({"provider": provider, "subject": subject})
        for key, value in {**nested, **raw}.items():
            if value and key not in properties and key != "provider_name":
                properties[key] = value
    users.append({
        "userid": userid,
        "identities": entries,
        "properties": properties,
    })

groups = []
source_groups = site.acl_users.get("source_groups")
if source_groups is not None:
    for group_id in source_groups.listGroupIds():
        groups.append({
            "group_id": group_id,
            "title": group_id,
            "members": list(source_groups._group_principal_map.get(group_id, ())),
        })

print(json.dumps(
    {"source": "pas.plugins.authomatic", "users": users, "groups": groups},
    indent=2, ensure_ascii=False,
))
```

Two things in that script are not decoration, and both were found by running it
against a real authomatic store rather than by reading the source.

**`setSite(site)` is required.**
`UserIdentities.propertysheet` reads authomatic's configuration out of the
registry, and the registry is a *local* utility that `queryUtility` finds
only once the site is the active component site.
Traversing to `app.Plone` does not make it one.
Without the call, the script dies on the first user with
`AttributeError: 'NoneType' object has no attribute 'forInterface'`.
On a site with no authomatic users it exits `0` and prints an empty,
perfectly valid dump instead, which is worse.

**Read `_identities`, not `propertysheet`.**
The property sheet is *derived*: it is rebuilt by walking the providers
currently in `json_config` and applying each one's `propertymap`.
An identity whose provider has since been removed from the
configuration, or renamed, or never configured on this site, contributes
nothing to it, silently and without an error.
The stored `UserIdentity` still holds the name, the address and the rest.
Reading the sheet would hand you users with no address at all, and every
one of them is then skipped on import for exactly that reason.

The keys in `properties` are therefore the provider's own (`name`, `link`,
`picture`, `first_name`) rather than Plone's—and, because the extraction merges
the provider's document into the stored identity, the raw ones beside them.
A GitHub dump carries `blog` and `html_url` as well as `name` and `link`.

This is exactly why the conversion reads the target site's property map.
`link` is authomatic's own name for a homepage, and its GitHub parser sets it
from `html_url`—the GitHub profile page. A site that maps `blog` to `home_page`
means the person's own site, and only that map can say so. Converted without
it, every migrated user's homepage is their GitHub profile and a `bio` nothing
names is dropped.


```{important}
Do not carry `UserIdentities._secret` across.
`pas.plugins.authomatic` gives each user a random secret and treats it as a password.
No human knows it and none could type it, so moving it moves a credential nobody can use into a file that gets copied around.
```

## Alternatives

| Tool | Moves | Use it when |
|---|---|---|
| `pas.plugins.identity.migration` | A site **in place**, with both plugins installed in the same instance | There is one site and it is staying put. See {doc}`/how-to-guides/migrate/from-authomatic`. |
| `plone.exportimport` | Content | Always, alongside this. It does not know about the identity store, so a site restored with it alone has profiles nobody can sign in to. Export content with `plone-exporter` and principals with `identity-exporter`. |

## Related

- {doc}`/how-to-guides/operate/export-and-import-principals`—the commands
- {doc}`migration-reports`—what a run reports
- {doc}`profiles-and-groups`—what an imported person becomes
- {doc}`/concepts/email-verification`—what a verified address means here
