"""Capture the Volto half of the side-by-side pairs on the pages reference.

Each test here has a twin in ``aurora/test_pages.py`` capturing the same page
in Plone Aurora, under the same name with ``-aurora`` in place of ``-volto``.
Both are shown side by side in {doc}`/reference/pages`.

The pages come from the demo's identity provider, which has the groups, the
Profile and the authorization server the pages need.
"""

from .conftest import _token
from .conftest import ADMIN
from .conftest import DEMO_USER
from .conftest import IDP
from .conftest import RP
from collections.abc import Iterator
from contextlib import contextmanager
from playwright.sync_api import Page

import json
import pytest
import urllib.error
import urllib.parse
import urllib.request


#: A group of the demo's, with Dana in it.
GROUP = "/groups/foundation-members"
#: Dana's Profile.
PROFILE = "/profiles/dana"
#: The page holding the sign-in block, created on first use.
BLOCK_PAGE = "sign-in-block"
#: Registry record naming the fields a profile must carry.
REQUIRED_FIELDS = "pas.plugins.identity.required_profile_fields"
#: A loopback address nothing listens on: the handoff page only asks, and
#: these captures never allow it.
LOOPBACK = "http://127.0.0.1:8765/"


def _api(
    method: str, path: str, token: str, body: dict | None = None, base: str = IDP
) -> dict:
    """Call the demo site's REST API.

    :param method: HTTP method.
    :param path: Site-relative path, without ``++api++``.
    :param token: The caller's token.
    :param body: JSON body, if any.
    :param base: Site base URL.
    :returns: The decoded answer, or an empty dict for an empty one.
    """
    request = urllib.request.Request(
        f"{base}/++api++{path}",
        data=json.dumps(body).encode() if body is not None else None,
        headers={
            "Accept": "application/json",
            "Content-Type": "application/json",
            "Authorization": f"Bearer {token}",
        },
        method=method,
    )
    with urllib.request.urlopen(request) as response:
        raw = response.read()
    return json.loads(raw) if raw else {}


def _sign_in(page: Page, base: str, login: str, password: str) -> Page:
    """Sign a page in with a token cookie, as ``page_as_admin`` does.

    :param page: The page.
    :param base: Site base URL.
    :param login: User name.
    :param password: Password.
    :returns: The page, signed in.
    """
    token = _token(base, login, password)
    host = urllib.parse.urlparse(base).hostname
    page.context.add_cookies([
        {"name": "auth_token", "value": token, "domain": host, "path": "/"}
    ])
    return page


@contextmanager
def _held_profile(admin: str) -> Iterator[None]:
    """Hold Dana's Profile incomplete for the length of a capture.

    The site requires one more field, and Dana's Profile is written to, which
    is when its state is worked out again. Both are undone afterwards, even
    when the capture fails, so the demo is left as it was.

    A write that changes nothing is not a modification, and leaves the state
    alone, so each one sets the field and then empties it.

    :param admin: The administrator's token.
    """

    def rewrite() -> None:
        _api("PATCH", PROFILE, admin, {"description": "-"})
        _api("PATCH", PROFILE, admin, {"description": ""})

    before = _api("GET", f"/@registry/{REQUIRED_FIELDS}", admin)
    _api("PATCH", "/@registry", admin, {REQUIRED_FIELDS: ["description"]})
    rewrite()
    try:
        yield
    finally:
        _api("PATCH", "/@registry", admin, {REQUIRED_FIELDS: before or []})
        rewrite()


def test_login(anonymous_page, shot) -> None:
    """The login page, offering the providers."""
    anonymous_page.goto(f"{IDP}/login?choose=1")
    anonymous_page.wait_for_selector("button:has-text('GitHub')")
    shot.capture("login-volto")


@pytest.mark.site(RP)
def test_sign_in_methods(page_as_admin, shot) -> None:
    """A person's own sign-in methods."""
    page_as_admin.goto(f"{RP}/identity/sign-in-methods")
    page_as_admin.get_by_role("tab", name="Sign-in methods").wait_for()
    shot.capture("sign-in-methods-volto")


def test_complete_profile(page, shot) -> None:
    """The page the profile gate holds a user on, naming what is missing."""
    admin = _token(IDP, *ADMIN)
    with _held_profile(admin):
        _sign_in(page, IDP, *DEMO_USER)
        page.goto(f"{IDP}/identity/complete-profile")
        # Prove the hold took: a complete profile renders the page as well,
        # saying there is nothing to do.
        page.get_by_role("link", name="Edit your profile").wait_for()
        shot.capture("complete-profile-volto")


@pytest.mark.site(IDP)
def test_login_handoff(page_as_admin, shot) -> None:
    """The question a local application's token request ends in."""
    query = urllib.parse.urlencode({"return_url": LOOPBACK, "state": "docs"})
    page_as_admin.goto(f"{IDP}/login?{query}")
    page_as_admin.wait_for_url("**/identity/login-handoff")
    page_as_admin.get_by_role("button", name="Allow").wait_for()
    shot.capture("login-handoff-volto")


@pytest.mark.site(IDP)
def test_providers(page_as_admin, shot) -> None:
    """The identity providers control panel."""
    page_as_admin.goto(f"{IDP}/controlpanel/identity-providers")
    page_as_admin.locator("tr", has_text="GitHub").wait_for()
    shot.capture("providers-volto")


@pytest.mark.site(IDP)
def test_provider_edit(page_as_admin, shot) -> None:
    """A provider's edit form."""
    page_as_admin.goto(f"{IDP}/controlpanel/identity-providers/github/edit")
    page_as_admin.wait_for_selector("text=Accounts", timeout=15_000)
    shot.capture("provider-edit-volto")


@pytest.mark.site(IDP)
def test_clients(page_as_admin, shot) -> None:
    """The OAuth clients control panel."""
    page_as_admin.goto(f"{IDP}/controlpanel/identity-clients")
    page_as_admin.get_by_text("Plone Content Site").first.wait_for()
    shot.capture("clients-volto")


@pytest.mark.site(IDP)
def test_user_account(page_as_admin, shot) -> None:
    """Dana's account, as an administrator sees it."""
    page_as_admin.goto(f"{IDP}/controlpanel/users/{DEMO_USER[0]}/account")
    page_as_admin.get_by_text(DEMO_USER[0]).first.wait_for()
    shot.capture("user-account-volto", mask=[page_as_admin.locator("time")])


@pytest.fixture
def dana_in_group() -> Iterator[None]:
    """Put Dana in the group for a capture, and take her out again.

    The demo's groups start empty: their members come from the federation.
    """
    admin = _token(IDP, *ADMIN)
    group = GROUP.rsplit("/", 1)[-1]
    _api("PATCH", f"/@groups/{group}", admin, {"users": {DEMO_USER[0]: True}})
    try:
        yield
    finally:
        _api("PATCH", f"/@groups/{group}", admin, {"users": {DEMO_USER[0]: False}})


@pytest.mark.site(IDP)
def test_manage_members(page_as_admin, dana_in_group, shot) -> None:
    """A group's members page."""
    page_as_admin.goto(f"{IDP}{GROUP}/manage-members")
    page_as_admin.get_by_text("Dana Example").first.wait_for()
    shot.capture("manage-members-volto")


@pytest.mark.site(IDP)
def test_profile_view(page_as_admin, shot) -> None:
    """Dana's Profile."""
    page_as_admin.goto(f"{IDP}{PROFILE}")
    page_as_admin.get_by_role("heading", name="Dana Example").first.wait_for()
    shot.capture("profile-view-volto")


@pytest.mark.site(IDP)
def test_group_view(page_as_admin, dana_in_group, shot) -> None:
    """A group's page, with its members."""
    page_as_admin.goto(f"{IDP}{GROUP}")
    page_as_admin.get_by_text("Dana Example").first.wait_for()
    shot.capture("group-view-volto")


def test_sign_in_block(page, shot) -> None:
    """The sign-in block, welcoming Dana with a summary of her account.

    Dana rather than the administrator: the summary is about the reader's
    Profile and addresses, and the administrator has neither. The page holding
    the block is created and published through the API the first time, so a
    fresh demo stack needs nothing done by hand.
    """
    admin = _token(IDP, *ADMIN)
    try:
        _api("GET", f"/{BLOCK_PAGE}", admin)
    except urllib.error.HTTPError as error:
        if error.code != 404:
            raise
        _api(
            "POST",
            "/",
            admin,
            {
                "@type": "Document",
                "id": BLOCK_PAGE,
                "title": "Welcome",
                "blocks": {
                    "title": {"@type": "title"},
                    "signin": {"@type": "identitySignIn"},
                },
                "blocks_layout": {"items": ["title", "signin"]},
            },
        )
    if _api("GET", f"/{BLOCK_PAGE}", admin).get("review_state") != "published":
        _api("POST", f"/{BLOCK_PAGE}/@workflow/publish", admin)
    _sign_in(page, IDP, *DEMO_USER)
    page.goto(f"{IDP}/{BLOCK_PAGE}")
    page.get_by_text("Hello Dana Example!").wait_for()
    shot.capture("sign-in-block-volto", mask=[page.locator("time")])
