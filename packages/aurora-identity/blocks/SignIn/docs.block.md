---
block: identitySignIn
---

Shows the ways in to a visitor, and a welcome card to a user who is signed in. The block stores only what the welcome card says: its greeting and which of its lines to show. The identity providers are not stored in the block; they are read from the site when the page renders.

Each line of the welcome card shows by default, so a block with no data shows everything.

### Fields

- `greeting`: the welcome message, as plain text. `{username}` and `{fullname}` are replaced with the signed-in user's userid and full name. Without a value, the block greets the user with its translated default, `Hello {fullname}!` in English.
- `showProfile`: `false` hides the link to the user's Profile. Without a value, the link is shown.
- `showEmail`: `false` hides the user's preferred email address. Without a value, it is shown.
- `showProvider`: `false` hides the name of the provider the user signed in with last. Without a value, it is shown.
- `showLastLogin`: `false` hides the date and time of the user's last sign-in. Without a value, it is shown.
- `previewAnonymous`: `true` makes the editor's preview show what an anonymous visitor sees, instead of the welcome card. Only the editor reads it. Without a value, it is `false`.

### Examples

```json
{
  "@type": "identitySignIn"
}
```

```json
{
  "@type": "identitySignIn",
  "greeting": "Welcome back, {fullname}.",
  "showEmail": false,
  "showLastLogin": false
}
```
