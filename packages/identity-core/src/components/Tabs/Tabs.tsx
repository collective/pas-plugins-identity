/**
 * React Aria's tabs, with the basic style `@plone/components` gave them.
 *
 * `@plone/components` 5.0.0-alpha.10, the version Plone Aurora
 * 1.0.0-alpha.38 installs, no longer has `Tabs` or its stylesheet. These are
 * what a frontend gets when its `IdentityUIProvider` lends no tabs of its own:
 * Volto's, which render as they did with `@plone/components`' `Tabs`. Aurora
 * lends Quanta's.
 * @module components/Tabs/Tabs
 */
import { Tab, TabList, TabPanel, Tabs } from 'react-aria-components';

import './Tabs.css';

export { Tab, TabList, TabPanel, Tabs };
