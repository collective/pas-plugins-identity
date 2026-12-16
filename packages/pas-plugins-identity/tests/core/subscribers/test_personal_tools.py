"""Keeping the ``profile`` personal tool's condition after another import.

``plone.volto`` declares a ``profile`` personal tool under the same id as this
package's, offered to every member. Importing its actions after this package's
-- installing ``plone.volto`` later, or running its upgrade step 1102 on a site
that has this package -- replaced this package's condition with its own, and a
member with a Profile was offered two entries named Profile.
"""

from ..test_personal_tools import personal_tools
from ..test_personal_tools import users  # noqa: F401 - a fixture
from pas.plugins.identity.core.subscribers.personal_tools import PROFILE_AVAILABLE
from plone import api

import pytest


PLONE_VOLTO = "profile-plone.volto:default"


def profile_action():
    """Return the ``profile`` personal tool.

    :returns: The action.
    """
    return api.portal.get_tool("portal_actions")["personal_tools"]["profile"]


@pytest.mark.usefixtures("users")
class TestAfterPloneVoltoImportsItsActions:
    @pytest.fixture(autouse=True)
    def _setup(self, portal) -> None:
        self.portal = portal
        setup = api.portal.get_tool("portal_setup")
        # The step plone.volto's upgrade 1102 runs, from its own profile.
        setup.runImportStepFromProfile(PLONE_VOLTO, "actions")

    def test_the_condition_is_this_packages(self):
        assert profile_action().available_expr == PROFILE_AVAILABLE

    @pytest.mark.parametrize(
        "userid,expected",
        [
            ["bob", ["profile", "preferences", "identities"]],
            ["alice", ["identity_profile", "preferences", "identities"]],
        ],
    )
    def test_one_profile_entry(self, userid: str, expected: list):
        actions = personal_tools(self.portal, userid)
        assert [action["id"] for action in actions] == expected


def test_the_condition_matches_the_profile(portal):
    """The constant and ``actions.xml`` say the same thing."""
    assert profile_action().available_expr == PROFILE_AVAILABLE


def test_a_site_without_the_category_is_left_alone(portal):
    """Nothing to correct, and nothing created."""
    tool = api.portal.get_tool("portal_actions")
    tool.manage_delObjects(["personal_tools"])
    setup = api.portal.get_tool("portal_setup")
    setup.runImportStepFromProfile("profile-Products.CMFPlone:plone", "rolemap")
    assert "personal_tools" not in tool.objectIds()


def test_a_site_without_the_profile_entry_is_left_alone(portal):
    """A site that removed ``profile`` does not get it back."""
    category = api.portal.get_tool("portal_actions")["personal_tools"]
    category.manage_delObjects(["profile"])
    setup = api.portal.get_tool("portal_setup")
    setup.runImportStepFromProfile("profile-Products.CMFPlone:plone", "rolemap")
    assert "profile" not in category.objectIds()
