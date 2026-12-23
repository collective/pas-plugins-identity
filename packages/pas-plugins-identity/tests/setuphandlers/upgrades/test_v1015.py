"""Version 1015: Sign-in methods under the frontends' namespace (#181).

``default`` 1015 runs the upgrade steps of ``core`` and ``contenttypes``, and
``core`` 1001 re-imports the actions. Driven against the state a 1014 site is
in: ``core`` at 1000, and the entry at the path the alpha releases used.
"""

from pas.plugins.identity import PACKAGE_NAME
from pas.plugins.identity.core.frontend import AURORA_PROFILE
from plone import api

import pytest


CORE = f"{PACKAGE_NAME}:core"


@pytest.fixture
def at_1014(portal, setup_tool):
    """Put the site where a 1014 site is.

    :param portal: The Plone site.
    :param setup_tool: ``portal_setup``.
    :returns: The ``identities`` action.
    """
    action = api.portal.get_tool("portal_actions")["personal_tools"]["identities"]
    action._setPropValue("url_expr", "string:/identities")
    setup_tool.setLastVersionForProfile(CORE, "1000")
    return action


class TestSignInMethodsMoves:
    @pytest.fixture(autouse=True)
    def _setup(self, at_1014, setup_tool, upgrade_from) -> None:
        self.action = at_1014
        self.setup = setup_tool
        upgrade_from("1014")

    def test_it_points_at_the_namespace(self):
        assert self.action.url_expr == "string:/identity/sign-in-methods"

    def test_core_is_upgraded(self):
        assert self.setup.getLastVersionForProfile(CORE) == ("1001",)

    def test_nothing_is_left_to_do(self, installer):
        """From the add-ons control panel, which upgrades ``default`` only."""
        assert not installer.upgrade_info(PACKAGE_NAME)["available"]
        assert self.setup.listUpgrades(CORE) == []


class TestOnASiteRunningAurora:
    @pytest.fixture(autouse=True)
    def _setup(self, portal, setup_tool, upgrade_from) -> None:
        setup_tool.runAllImportStepsFromProfile(f"profile-{AURORA_PROFILE}")
        # Applying a profile records its dependencies at today's versions, so
        # the site is put back at 1014 afterwards.
        setup_tool.setLastVersionForProfile(CORE, "1000")
        category = api.portal.get_tool("portal_actions")["personal_tools"]
        self.action = category["identities"]
        self.action._setPropValue("url_expr", "string:/@@identities")
        upgrade_from("1014")

    def test_it_points_at_auroras_namespace(self):
        """The actions import puts Volto's path in, and the subscriber that
        follows every import puts Aurora's back."""
        assert self.action.url_expr == "string:/@@identity/sign-in-methods"
