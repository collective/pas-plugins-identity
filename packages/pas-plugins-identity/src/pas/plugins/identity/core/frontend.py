"""Which frontend a site runs, for the links the backend hands out.

The personal tools are links into the frontend, and the frontends do not keep
their pages at the same paths: Volto's are ``/identity/sign-in-methods`` and
``/personal-information``, Plone Aurora's follow the ``@@`` convention of its
CMS UI, ``/@@identity/sign-in-methods`` and ``/@@personal-information``. The
actions carry Volto's, which is what a site gets by default. A site that runs
Aurora also applies the ``aurora`` profile, and the actions then carry
Aurora's.

The profile changes nothing itself: an actions import would replace the
actions' properties with what its own XML says, and so would every later
import of ``core``, of the server profile or of ``plone.volto``, which declare
some of the same actions. So :func:`apply_aurora_urls` puts Aurora's paths
back after every profile import, as long as the ``aurora`` profile is
installed, from the subscriber in :mod:`.subscribers.personal_tools`.
"""

from pas.plugins.identity import PACKAGE_NAME
from plone import api
from Products.CMFCore.ActionsTool import ActionsTool
from Products.GenericSetup.tool import SetupTool


#: The profile a site that runs Plone Aurora applies.
AURORA_PROFILE = f"{PACKAGE_NAME}:aurora"

#: What GenericSetup answers for a profile that was never applied.
UNKNOWN = "unknown"

#: The personal tools category.
CATEGORY = "personal_tools"

#: Aurora's path for each personal tool that links into the frontend, by
#: action id. ``identity_profile`` is absent: its URL comes from
#: ``@@identity-profile-url``, which asks :func:`uses_aurora` itself.
#: ``applications`` exists only with the authorization server.
AURORA_URLS = {
    "profile": "string:/@@personal-information",
    "preferences": "string:/@@personal-preferences",
    "identities": "string:/@@identity/sign-in-methods",
    "applications": "string:/@@identity/applications",
    "plone_setup": "string:/@@controlpanel",
}

#: Where each frontend edits the signed-in user's own properties.
PERSONAL_INFORMATION = {
    "volto": "personal-information",
    "aurora": "@@personal-information",
}


def uses_aurora(setup_tool: SetupTool | None = None) -> bool:
    """Tell whether the site has applied the ``aurora`` profile.

    :param setup_tool: The site's setup tool, when the caller has it.
    :returns: Whether it has.
    """
    tool = setup_tool or api.portal.get_tool("portal_setup")
    return tool.getLastVersionForProfile(AURORA_PROFILE) not in (UNKNOWN, None)


def personal_information_path() -> str:
    """Return the path of the frontend's own personal information form.

    :returns: The path, without a leading slash.
    """
    return PERSONAL_INFORMATION["aurora" if uses_aurora() else "volto"]


def apply_aurora_urls(actions_tool: ActionsTool) -> None:
    """Point the personal tools at Aurora's pages.

    Only the actions the site has are changed: one that is missing, such as
    ``applications`` on a site without the authorization server, is not
    created.

    :param actions_tool: The site's ``portal_actions``.
    """
    category = actions_tool.get(CATEGORY)
    if category is None:
        return
    for action_id, url in AURORA_URLS.items():
        action = category.get(action_id)
        if action is not None and action.url_expr != url:
            action._setPropValue("url_expr", url)
