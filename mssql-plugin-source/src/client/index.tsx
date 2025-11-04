// @ts-nocheck
import { DatabaseOutlined } from '@ant-design/icons';
import { Plugin } from '@nocobase/client';
import { ConfigurationForm } from './ConfigurationForm';
import { DATA_SOURCE_TYPE, NAMESPACE } from '../constants';
import enUS from '../locale/en-US.json';
import zhCN from '../locale/zh-CN.json';

export class PluginDataSourceMSSQLClient extends Plugin {
  async afterAdd() {
    // Register locale
    this.app.i18n.addResources('en-US', NAMESPACE, enUS);
    this.app.i18n.addResources('zh-CN', NAMESPACE, zhCN);
  }

  async load() {
    // Get data source manager plugin
    const dsManagerPlugin = this.app.pm.get('@nocobase/plugin-data-source-manager');

    if (!dsManagerPlugin) {
      console.warn('[MSSQL DataSource] Data Source Manager plugin not found, will retry later');
      return;
    }

    console.log('[MSSQL DataSource] ConfigurationForm:', ConfigurationForm);
    console.log('[MSSQL DataSource] ConfigurationForm type:', typeof ConfigurationForm);

    // Registration options
    const registrationOptions = {
      name: DATA_SOURCE_TYPE,
      label: this.app.i18n.t('External MSSQL Database', { ns: NAMESPACE }),
      icon: DatabaseOutlined,
      DataSourceSettingsForm: ConfigurationForm,
    };

    console.log('[MSSQL DataSource] Registration options:', registrationOptions);

    // Register MSSQL external datasource type
    if (typeof dsManagerPlugin.registerDataSourceType === 'function') {
      console.log('[MSSQL DataSource] Using registerDataSourceType');
      dsManagerPlugin.registerDataSourceType(DATA_SOURCE_TYPE, registrationOptions);
    } else if (typeof dsManagerPlugin.registerType === 'function') {
      console.log('[MSSQL DataSource] Using registerType');
      dsManagerPlugin.registerType(DATA_SOURCE_TYPE, registrationOptions);
    } else {
      console.error('[MSSQL DataSource] No registration method found on data source manager');
      console.error('[MSSQL DataSource] Available methods:', Object.keys(dsManagerPlugin));
      return;
    }

    // Verify registration
    if (dsManagerPlugin.types) {
      const registered = dsManagerPlugin.types.get(DATA_SOURCE_TYPE);
      console.log('[MSSQL DataSource] Registered type:', registered);
      console.log('[MSSQL DataSource] DataSourceSettingsForm from registered:', registered?.DataSourceSettingsForm);
    }

    console.log('[MSSQL DataSource] Client plugin loaded successfully - v1.0.0');
  }
}

// Ensure both named and default export for compatibility
export default PluginDataSourceMSSQLClient;
export { PluginDataSourceMSSQLClient };
