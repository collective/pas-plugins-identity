import type { ConfigType } from '@plone/registry';
import installBlocks from './config/blocks';
import installContent from './config/content';
import installReducers from './config/reducers';
import installRoutes from './config/routes';
import installSettings from './config/settings';
import installMenu from './config/menu';
import installViews from './config/views';
import installWidgets from './config/widgets';

import './styles.css';

function applyConfig(config: ConfigType) {
  installSettings(config);
  installReducers(config);
  installRoutes(config);
  installMenu(config);
  installContent(config);
  installViews(config);
  installWidgets(config);
  installBlocks(config);

  return config;
}

export default applyConfig;
