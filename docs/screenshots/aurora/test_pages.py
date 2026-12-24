"""Capture the Aurora half of the side-by-side pairs on the pages reference.

Each test here has a twin in ``../test_pages.py`` capturing the same page in
Volto, under the same name with ``-volto`` in place of ``-aurora``. Both are
shown side by side in {doc}`/reference/pages`.

The acceptance server starts with nothing but the Dex provider, so what a page
needs -- a member, a group, a page holding the sign-in block, an OAuth client
-- is created through the REST API, the way the add-on's acceptance tests do,
and removed again afterwards.
"""

from .conftest import AURORA
from .conftest import BACKEND
from .conftest import DEX_USER
from collections.abc import Iterator
from contextlib import contextmanager
from contextlib import suppress
from playwright.sync_api import Page

import base64
import json
import pytest
import urllib.error
import urllib.parse
import urllib.request


#: The acceptance server's Manager. Public: a test fixture's credentials.
ADMIN = ("admin", "secret")
#: A member these captures create.
MEMBER = {
    "username": "docs-member",
    "password": "docs-member-secret-181",
    "fullname": "Dana Example",
    "email": "docs-member@example.org",
}
#: A group these captures create, with the member in it.
GROUP = "foundation-members"
#: The page holding the sign-in block.
BLOCK_PAGE = "sign-in-block"
#: An OAuth client, for the clients control panel.
CLIENT = {
    "client_id": "docs-app",
    "title": "Plone Content Site",
    "redirect_uris": ["http://localhost:4000/callback"],
    "scope": ["openid", "profile", "email"],
}
#: Registry record naming the fields a profile must carry.
REQUIRED_FIELDS = "pas.plugins.identity.required_profile_fields"
#: The authorization server's add-on.
SERVER_ADDON = "pas.plugins.identity.server"
#: A loopback address nothing listens on; these captures never allow it.
LOOPBACK = "http://127.0.0.1:8765/"


def _api(method: str, path: str, body: dict | None = None) -> dict:
    """Call the acceptance site's REST API as its Manager.

    :param method: HTTP method.
    :param path: Path below ``++api++``.
    :param body: JSON body, if any.
    :returns: The decoded answer, or an empty dict for an empty one.
    """
    credentials = base64.b64encode(":".join(ADMIN).encode()).decode()
    request = urllib.request.Request(
        f"{BACKEND}/++api++{path}",
        data=json.dumps(body).encode() if body is not None else None,
        headers={
            "Accept": "application/json",
            "Content-Type": "application/json",
            "Authorization": f"Basic {credentials}",
        },
        method=method,
    )
    with urllib.request.urlopen(request) as response:
        raw = response.read()
    return json.loads(raw) if raw else {}


def _quietly(method: str, path: str, body: dict | None = None) -> None:
    """Call the API, ignoring a refusal: for removing what may not be there.

    :param method: HTTP method.
    :param path: Path below ``++api++``.
    :param body: JSON body, if any.
    """
    with suppress(urllib.error.HTTPError):
        _api(method, path, body)


def _site_path(url: str) -> str:
    """Turn a backend URL into a path below the site.

    :param url: An ``@id``.
    :returns: The path, as Aurora serves it.
    """
    return urllib.parse.urlparse(url).path.removeprefix(
        urllib.parse.urlparse(BACKEND).path
    )


def _found(query: str) -> str:
    """The path of the one item a catalog search finds.

    :param query: The query string.
    :returns: Its path below the site.
    """
    items = _api("GET", f"/@search?{query}")["items"]
    assert len(items) == 1, f"{len(items)} items found for {query}"
    return _site_path(items[0]["@id"])


def _profile_of(address: str) -> str:
    """The path of the Profile carrying an address.

    The catalog has no index for a Profile's addresses, so each Profile is
    read, the way the add-on's acceptance tests find one.

    :param address: The address.
    :returns: Its path below the site.
    """
    items = _api("GET", "/@search?portal_type=UserProfile&b_size=100")["items"]
    for item in items:
        path = _site_path(item["@id"])
        if address in (_api("GET", path).get("emails") or []):
            return path
    raise LookupError(f"No Profile carries {address}")


@pytest.fixture(scope="module")
def content() -> Iterator[dict[str, str]]:
    """A member in a group, and a page holding the sign-in block.

    :returns: The paths of the member's Profile and of the group's page.
    """
    _quietly("DELETE", f"/@users/{MEMBER['username']}")
    _quietly("DELETE", f"/@groups/{GROUP}")
    _quietly("DELETE", f"/{BLOCK_PAGE}")
    _api("POST", "/@users", MEMBER)
    _api("POST", "/@groups", {"groupname": GROUP, "title": "Foundation Members"})
    _api("PATCH", f"/@groups/{GROUP}", {"users": {MEMBER["username"]: True}})
    _api(
        "POST",
        "/",
        {
            "@type": "Document",
            "id": BLOCK_PAGE,
            "title": "Welcome",
            "blocks": {"signin": {"@type": "identitySignIn"}},
            "blocks_layout": {"items": ["signin"]},
        },
    )
    _api("POST", f"/{BLOCK_PAGE}/@workflow/publish")
    try:
        yield {
            # `getId`, not `userid`: the catalog ignores a query on `userid`,
            # and would answer with every Profile.
            "profile": _found(f"portal_type=UserProfile&getId={MEMBER['username']}"),
            "group": _found(f"portal_type=UserGroup&getId={GROUP}"),
        }
    finally:
        _quietly("DELETE", f"/{BLOCK_PAGE}")
        _quietly("DELETE", f"/@groups/{GROUP}")
        _quietly("DELETE", f"/@users/{MEMBER['username']}")


def _sign_in(page: Page, login: str, password: str) -> Page:
    """Sign a page in to Aurora with a password, through Aurora's own form.

    The add-on keeps that form at ``/fallback_login``. The redirect after it
    is client-side, so only the address changing is waited for.

    :param page: The page.
    :param login: User name.
    :param password: Password.
    :returns: The page, signed in.
    """
    page.goto(f"{AURORA}/fallback_login")
    page.locator('input[name="username"]').fill(login)
    page.locator('input[name="password"]').fill(password)
    page.locator('input[name="password"]').press("Enter")
    page.wait_for_url(
        lambda url: not url.endswith("/fallback_login"), wait_until="commit"
    )
    return page


@pytest.fixture
def page_as_admin(page: Page) -> Page:
    """A page signed in to Aurora as the Manager, who has no identity at Dex.

    :param page: Playwright's page fixture.
    :returns: The page, signed in.
    """
    return _sign_in(page, *ADMIN)


@contextmanager
def _held_profile(profile: str) -> Iterator[None]:
    """Hold a Profile incomplete for the length of a capture.

    The field is required for the capture only, and the Profile is written to,
    which is when its state is worked out again. Both are undone afterwards,
    the write included, so the Profile is complete again.

    A write that changes nothing is not a modification, and leaves the state
    alone, so each one sets the field and then empties it.

    :param profile: The Profile's path below the site.
    """

    def rewrite() -> None:
        _api("PATCH", profile, {"description": "-"})
        _api("PATCH", profile, {"description": ""})

    _api("PATCH", "/@registry", {REQUIRED_FIELDS: ["description"]})
    rewrite()
    try:
        yield
    finally:
        _api("PATCH", "/@registry", {REQUIRED_FIELDS: []})
        rewrite()


def test_login(anonymous_page, shot) -> None:
    """The login page, offering the providers."""
    anonymous_page.goto(f"{AURORA}/login?choose=1")
    anonymous_page.get_by_role("button", name="Dex", exact=True).wait_for()
    shot.capture("login-aurora")


def test_sign_in_methods(page_signed_in, shot) -> None:
    """A person's own sign-in methods."""
    page_signed_in.goto(f"{AURORA}/@@identity/sign-in-methods")
    page_signed_in.get_by_role("heading", name="Sign-in methods").wait_for()
    shot.capture("sign-in-methods-aurora")


def test_complete_profile(page_signed_in, shot) -> None:
    """The page the profile gate holds a user on, naming what is missing.

    The Dex user's Profile only exists once they have signed in, so it is
    held after the sign-in, and the gate holds them on the next page.
    """
    page = page_signed_in
    with _held_profile(_profile_of(DEX_USER[0])):
        page.goto(f"{AURORA}/@@identity/complete-profile")
        page.get_by_role("link", name="Edit your profile").wait_for()
        shot.capture("complete-profile-aurora")


def test_login_handoff(page_signed_in, shot) -> None:
    """The question a local application's token request ends in."""
    query = urllib.parse.urlencode({"return_url": LOOPBACK, "state": "docs"})
    page_signed_in.goto(f"{AURORA}/login?{query}")
    page_signed_in.wait_for_url("**/@@identity/login-handoff")
    page_signed_in.get_by_role("button", name="Allow").wait_for()
    shot.capture("login-handoff-aurora")


def test_providers(page_as_admin, shot) -> None:
    """The identity providers control panel."""
    page_as_admin.goto(f"{AURORA}/@@controlpanel/identity-providers")
    page_as_admin.get_by_text("Dex").first.wait_for()
    shot.capture("providers-aurora")


def test_provider_edit(page_as_admin, shot) -> None:
    """A provider's edit form."""
    page_as_admin.goto(f"{AURORA}/@@controlpanel/identity-providers/dex/edit")
    page_as_admin.get_by_role("button", name="Save").wait_for()
    shot.capture("provider-edit-aurora")


def test_clients(page_as_admin, shot) -> None:
    """The OAuth clients control panel, with one client registered."""
    _quietly("POST", f"/@addons/{SERVER_ADDON}/install")
    _quietly("DELETE", f"/@identity-clients/{CLIENT['client_id']}")
    _api("POST", "/@identity-clients", CLIENT)
    try:
        page_as_admin.goto(f"{AURORA}/@@controlpanel/identity-clients")
        page_as_admin.get_by_text(CLIENT["title"]).first.wait_for()
        shot.capture("clients-aurora")
    finally:
        _quietly("DELETE", f"/@identity-clients/{CLIENT['client_id']}")
        _quietly("POST", f"/@addons/{SERVER_ADDON}/uninstall")


def test_user_account(page_as_admin, content, shot) -> None:
    """The member's account, as an administrator sees it."""
    page_as_admin.goto(f"{AURORA}/@@controlpanel/users/{MEMBER['username']}/account")
    page_as_admin.get_by_role("heading", name=MEMBER["fullname"]).wait_for()
    shot.capture("user-account-aurora", mask=[page_as_admin.locator("time")])


def test_manage_members(page_as_admin, content, shot) -> None:
    """A group's members page."""
    page_as_admin.goto(f"{AURORA}/@@manage-members{content['group']}")
    page_as_admin.get_by_text(MEMBER["fullname"]).first.wait_for()
    shot.capture("manage-members-aurora")


def test_profile_view(page_as_admin, content, shot) -> None:
    """The member's Profile."""
    page_as_admin.goto(f"{AURORA}{content['profile']}")
    page_as_admin.get_by_text(MEMBER["fullname"]).first.wait_for()
    shot.capture("profile-view-aurora")


def test_group_view(page_as_admin, content, shot) -> None:
    """A group's page, with its members."""
    page_as_admin.goto(f"{AURORA}{content['group']}")
    page_as_admin.get_by_text(MEMBER["fullname"]).first.wait_for()
    shot.capture("group-view-aurora")


def test_sign_in_block(page, content, shot) -> None:
    """The sign-in block, welcoming the member with a summary of their account.

    The member rather than the Manager: the summary is about the reader's
    Profile and addresses, and the Manager has neither.
    """
    _sign_in(page, MEMBER["username"], MEMBER["password"])
    page.goto(f"{AURORA}/{BLOCK_PAGE}")
    page.get_by_text(f"Hello {MEMBER['fullname']}!").wait_for()
    shot.capture("sign-in-block-aurora", mask=[page.locator("time")])
