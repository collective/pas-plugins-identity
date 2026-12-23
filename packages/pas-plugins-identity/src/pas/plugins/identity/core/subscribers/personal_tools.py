"""Keep the ``profile`` personal tool's condition, whoever imports actions last.

``plone.volto`` declares the ``profile`` personal tool under the same id as
this package, and offers it to every member. This package offers it only to a
member without a Profile, who gets ``identity_profile`` instead. An actions
import replaces an action's properties with what its own profile says, so
whichever profile imports its actions last decides the condition: installing
``plone.volto`` after this package, or running its upgrade step that adds the
personal tools, offered a member with a Profile two entries named Profile.

So the condition is put back after every profile import, as long as this
package's ``identity_profile`` is there to stand in for it.

The same goes for the URLs on a site that runs Plone Aurora: see
:mod:`pas.plugins.identity.core.frontend`.
"""

from pas.plugins.identity.core.frontend import apply_aurora_urls
from pas.plugins.identity.core.frontend import AURORA_PROFILE
from pas.plugins.identity.core.frontend import uses_aurora
from Products.GenericSetup.interfaces import IProfileImportedEvent
from zope.component import adapter


#: The personal tools category.
CATEGORY = "personal_tools"

#: When the ``profile`` entry is offered: to a member with nowhere else to
#: go. The same expression as in ``profiles/core/actions.xml``.
PROFILE_AVAILABLE = (
    "python:member is not None and not path('portal/@@identity-profile-url')"
)


@adapter(IProfileImportedEvent)
def keep_profile_condition(event: IProfileImportedEvent) -> None:
    """Put back the ``profile`` entry's condition after an import.

    Does nothing on a site where this package's ``identity_profile`` entry
    is absent: that is a site without this package, or one that removed it,
    and Volto's own condition is then the right one.

    :param event: The import that finished.
    """
    category = event.tool.aq_parent.portal_actions.get(CATEGORY)
    if category is None or "identity_profile" not in category.objectIds():
        return
    profile = category.get("profile")
    if profile is None or profile.available_expr == PROFILE_AVAILABLE:
        return
    profile._setPropValue("available_expr", PROFILE_AVAILABLE)


@adapter(IProfileImportedEvent)
def keep_aurora_urls(event: IProfileImportedEvent) -> None:
    """Point the personal tools at Aurora's pages after an import.

    On the import of the ``aurora`` profile itself, and after any import on a
    site that has applied it. GenericSetup records the profile as applied in
    a subscriber of its own to this event, which may run after this one, so
    the import of the profile is recognised by its id rather than by that
    record.

    :param event: The import that finished.
    """
    if event.profile_id not in (
        AURORA_PROFILE,
        f"profile-{AURORA_PROFILE}",
    ) and not uses_aurora(event.tool):
        return
    apply_aurora_urls(event.tool.aq_parent.portal_actions)
