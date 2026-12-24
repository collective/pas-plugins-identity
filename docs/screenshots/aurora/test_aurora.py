"""Capture the Aurora add-on's pages."""

from .conftest import AURORA


def test_aurora_login_page(anonymous_page, shot) -> None:
    """The login page, with the provider's button and its frame.

    ``?choose`` keeps a sole provider from being started at once, which is what
    a visitor sees when they ask for the options.
    """
    anonymous_page.goto(f"{AURORA}/login?choose=1")
    anonymous_page.get_by_role("button", name="Dex", exact=True).wait_for()
    shot.capture("aurora-login-page")


def test_aurora_identities_page(page_signed_in, shot) -> None:
    """A signed-in user's sign-in methods, inside the CMS UI's frame."""
    page_signed_in.goto(f"{AURORA}/@@identity/sign-in-methods")
    page_signed_in.get_by_role("heading", name="Sign-in methods").wait_for()
    shot.capture("aurora-identities-page")
