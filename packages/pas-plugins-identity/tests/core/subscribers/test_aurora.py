"""The ``aurora`` profile points the personal tools at Plone Aurora's pages.

Volto's paths are what a site gets by default. A site that runs Aurora applies
the ``aurora`` profile, and every personal tool that links into the frontend
then carries Aurora's ``@@`` path -- and keeps it after any later import that
would put Volto's back.
"""

from ..test_personal_tools import personal_tools
from ..test_personal_tools import users  # noqa: F401 - a fixture
from pas.plugins.identity import PACKAGE_NAME
from pas.plugins.identity.core.frontend import AURORA_PROFILE
from pas.plugins.identity.core.frontend import uses_aurora
from plone import api

import pytest


PLONE_VOLTO = "profile-plone.volto:default"
SERVER_PROFILE = f"profile-{PACKAGE_NAME}.server:default"


def apply(profile_id: str) -> None:
    """Apply a profile the way a site's own metadata would.

    :param profile_id: The profile, with its ``profile-`` prefix.
    """
    api.portal.get_tool("portal_setup").runAllImportStepsFromProfile(profile_id)


def urls(portal, userid: str) -> dict:
    """Map each personal tool a user is offered to its URL.

    :param portal: The Plone site.
    :param userid: The user.
    :returns: The URLs by action id, as the actions state them: a path,
        which the frontend resolves against the site.
    """
    return {action["id"]: action["url"] for action in personal_tools(portal, userid)}


@pytest.mark.usefixtures("users")
class TestByDefault:
    def test_the_site_does_not_use_aurora(self):
        assert not uses_aurora()

    def test_the_urls_are_voltos(self, portal):
        actual = urls(portal, "boss")
        assert actual["identities"] == "/identity/sign-in-methods"
        assert actual["profile"] == "/personal-information"
        assert actual["plone_setup"] == "/controlpanel"


@pytest.mark.usefixtures("users")
class TestWithTheAuroraProfile:
    @pytest.fixture(autouse=True)
    def _setup(self, portal) -> None:
        self.portal = portal
        self.base = portal.absolute_url()
        apply(f"profile-{AURORA_PROFILE}")

    def test_the_site_uses_aurora(self):
        assert uses_aurora()

    @pytest.mark.parametrize(
        "action_id,path",
        [
            ["profile", "@@personal-information"],
            ["preferences", "@@personal-preferences"],
            ["identities", "@@identity/sign-in-methods"],
            ["plone_setup", "@@controlpanel"],
        ],
    )
    def test_the_urls_are_auroras(self, action_id: str, path: str):
        assert urls(self.portal, "boss")[action_id] == f"/{path}"

    def test_the_profile_url_is_auroras_form(self, monkeypatch):
        """On a site without users as content, Aurora's own form."""
        monkeypatch.setattr(
            "pas.plugins.identity.core.browser.personal_tools.users_as_content",
            lambda: False,
        )
        with api.env.adopt_user(username="bob"):
            url = self.portal.restrictedTraverse("@@identity-profile-url")()
        assert url == f"{self.base}/@@personal-information"

    @pytest.mark.parametrize(
        "profile_id", [PLONE_VOLTO, f"profile-{PACKAGE_NAME}:core"]
    )
    def test_a_later_import_keeps_them(self, profile_id: str):
        """Importing actions that carry Volto's paths does not restore them."""
        api.portal.get_tool("portal_setup").runImportStepFromProfile(
            profile_id, "actions"
        )
        actual = urls(self.portal, "boss")
        assert actual["identities"] == "/@@identity/sign-in-methods"
        assert actual["preferences"] == "/@@personal-preferences"

    def test_the_server_adds_applications_at_auroras_path(self):
        apply(SERVER_PROFILE)
        assert urls(self.portal, "boss")["applications"] == "/@@identity/applications"

    def test_no_action_is_created(self):
        """``applications`` needs the server, and stays absent without it."""
        category = api.portal.get_tool("portal_actions")["personal_tools"]
        assert "applications" not in category.objectIds()

    def test_an_uninstall_forgets_it(self, installer):
        installer.uninstall_product(PACKAGE_NAME)
        assert not uses_aurora()


def test_the_profile_is_hidden_from_the_add_ons_panel(portal):
    from pas.plugins.identity.setuphandlers import HiddenProfiles

    assert AURORA_PROFILE in HiddenProfiles().getNonInstallableProfiles()
