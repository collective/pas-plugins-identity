"""Take a site to profile version 1015.

Since 1014 ``default`` is no more than its dependencies on ``core`` and
``contenttypes``, and a change to what either installs is an upgrade step of
that profile. The add-ons control panel offers ``default``'s steps and no
others, so this one runs the two profiles' own: without it, an upgrade from
the control panel would leave ``core`` behind.

``core`` 1001 moved Sign-in methods under the frontends' namespace (#181).
"""

from pas.plugins.identity import logger
from pas.plugins.identity.setuphandlers import LAYER_PROFILES
from plone import api
from Products.GenericSetup.tool import SetupTool


def upgrade_layer_profiles(context: SetupTool) -> None:
    """Run the upgrade steps of ``core`` and ``contenttypes``.

    :param context: The setup tool running the upgrade.
    """
    setup = api.portal.get_tool("portal_setup")
    for profile_id in LAYER_PROFILES:
        before = setup.getLastVersionForProfile(profile_id)
        setup.upgradeProfile(profile_id)
        logger.info(
            "Upgraded %s from %s to %s",
            profile_id,
            before,
            setup.getLastVersionForProfile(profile_id),
        )
