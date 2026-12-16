"""Fixtures for the Aurora screenshots.

The demo stack runs Volto, so the Aurora add-on's pages are captured against the
stack its acceptance tests use instead: the add-on's acceptance server, Dex, and
the ``aurora/`` app's production build in front of them. From ``aurora/``, each
in its own shell::

    make acceptance-backend-start
    make acceptance-dex-start
    make acceptance-frontend-start
    make acceptance-provider

These captures then show the provider those tests configure, Dex, signing in
the user its configuration declares.
"""

from ..conftest import _reachable
from playwright.sync_api import Page

import pytest


#: The Aurora app, as ``make acceptance-frontend-start`` serves it.
AURORA = "http://localhost:3000"
#: The acceptance backend's site.
BACKEND = "http://localhost:55001/plone"
#: Dex, as ``make acceptance-dex-start`` runs it.
DEX = "http://127.0.0.1:5556/dex"
#: Dex's static user, from the add-on's test configuration of Dex. Public by
#: design: that Dex exists only for tests.
DEX_USER = ("erico@plone.org", "plone-test-password")


@pytest.fixture(scope="session", autouse=True)
def demo_stack() -> None:
    """Skip these captures when the Aurora stack is not up.

    Overrides the demo stack's check, which these captures do not need.
    """
    services = {
        "Aurora": AURORA,
        "the acceptance backend": f"{BACKEND}/++api++/@login-providers",
        "Dex": f"{DEX}/.well-known/openid-configuration",
    }
    missing = [name for name, url in services.items() if not _reachable(url)]
    if missing:
        pytest.skip(
            f"{', '.join(missing)} not answering. Start the Aurora acceptance "
            "stack from aurora/; see this package's docstring."
        )


@pytest.fixture
def page_signed_in(page: Page) -> Page:
    """A page signed in to Aurora through Dex, as a person would.

    Aurora keeps its session in a cookie of its own, set by its callback route,
    so there is no token to inject: the sign-in is the provider's.

    :param page: Playwright's page fixture.
    :returns: The page, signed in.
    """
    page.goto(f"{AURORA}/login?choose=1")
    page.get_by_role("button", name="Dex", exact=True).click()
    page.wait_for_url("**/dex/auth/**")
    page.locator('input[name="login"]').fill(DEX_USER[0])
    page.locator('input[name="password"]').fill(DEX_USER[1])
    page.locator('button[type="submit"]').click()
    page.wait_for_url(f"{AURORA}/")
    return page
