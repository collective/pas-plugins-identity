"""Server profile version 1003: Applications under the frontends' namespace.

Driven against the state a 1002 site is in: the entry at the path the alpha
releases used (#181).
"""

from .. import PROFILE_ID
from plone import api

import pytest


pytestmark = pytest.mark.portal(profiles=[PROFILE_ID])


class TestApplicationsMoves:
    @pytest.fixture(autouse=True)
    def _setup(self, portal) -> None:
        category = api.portal.get_tool("portal_actions")["personal_tools"]
        self.action = category["applications"]
        self.action._setPropValue("url_expr", "string:/applications")

        self.setup = api.portal.get_tool("portal_setup")
        self.setup.setLastVersionForProfile(PROFILE_ID, "1002")
        self.setup.upgradeProfile(PROFILE_ID)

    def test_it_points_at_the_namespace(self):
        assert self.action.url_expr == "string:/identity/applications"

    def test_the_profile_is_at_its_latest_version(self):
        assert self.setup.getLastVersionForProfile(PROFILE_ID) == ("1003",)
