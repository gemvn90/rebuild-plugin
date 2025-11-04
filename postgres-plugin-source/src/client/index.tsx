// @ts-nocheck
import { DatabaseOutlined } from '@ant-design/icons';
import { Plugin } from '@nocobase/client';
import { ConfigurationForm } from './ConfigurationForm';
import { DATA_SOURCE_TYPE, NAMESPACE } from '../constants';
import { PostgresGeneralCollectionTemplate } from './PostgresCollectionTemplate';
import { PostgresAddCollection } from './AddCollectionAction';
import enUS from '../locale/en-US.json';
import zhCN from '../locale/zh-CN.json';

export class PluginDataSourcePostgresClient extends Plugin {
  async afterAdd() {
    // Register locale
    this.app.i18n.addResources('en-US', NAMESPACE, enUS);
    this.app.i18n.addResources('zh-CN', NAMESPACE, zhCN);
  }

  async beforeLoad() {
    // Register collection templates early with datasource type
    this.app.dataSourceManager.addCollectionTemplates([PostgresGeneralCollectionTemplate]);
    
    // CRITICAL FIX: Patch the cached template instance
    // NocoBase caches templates and doesn't call constructor again
    // We need to fix the cached instance directly
    setTimeout(() => {
      try {
        const templates = this.app.dataSourceManager.collectionTemplateManager?.getTemplates?.();
        if (templates) {
          const postgresTemplate = templates.find(t => 
            t.name === 'general' && 
            t.constructor?.name?.includes('PostgresGeneralCollectionTemplate')
          );
          
          if (postgresTemplate) {
            // Force set properties on the cached instance
            postgresTemplate.supportDataSourceType = ['postgres-external'];
            postgresTemplate.availableFieldInterfaces = {
              include: [
                // Basic types
                'input', 'textarea', 'number', 'integer', 'percent', 'checkbox',
                'select', 'multipleSelect', 'radioGroup', 'checkboxGroup',
                // Date & Time
                'datetime', 'date', 'time',
                // Advanced
                'email', 'phone', 'url', 'color', 'icon', 'password',
                'json', 'richText', 'markdown',
                // Relations
                'linkTo', 'm2o', 'o2m', 'm2m', 'o2o', 'oho', 'obo',
                // System
                'id', 'createdAt', 'updatedAt', 'createdBy', 'updatedBy'
              ]
            };
            
            console.log('[PostgreSQL DataSource] ✅ Patched cached template instance with availableFieldInterfaces');
          }
        }
      } catch (error) {
        console.error('[PostgreSQL DataSource] Failed to patch template:', error);
      }
    }, 2000); // Wait for templates to be cached
    
    console.log('[PostgreSQL DataSource] Collection templates registered in beforeLoad');
  }

  async load() {
    // Get data source manager plugin
    const dsManagerPlugin = this.app.pm.get('@nocobase/plugin-data-source-manager');

    if (!dsManagerPlugin) {
      console.warn('[PostgreSQL DataSource] Data Source Manager plugin not found, will retry later');
      return;
    }

    // No patching needed - template class now has properties defined as plain fields
    console.log('[PostgreSQL DataSource] Template registered with availableFieldInterfaces');

    console.log('[PostgreSQL DataSource] ConfigurationForm:', ConfigurationForm);
    console.log('[PostgreSQL DataSource] ConfigurationForm type:', typeof ConfigurationForm);
    console.log('[PostgreSQL DataSource] PostgresAddCollection:', PostgresAddCollection);
    console.log('[PostgreSQL DataSource] PostgresAddCollection type:', typeof PostgresAddCollection);

    // Registration options
    const registrationOptions = {
      name: DATA_SOURCE_TYPE,
      label: this.app.i18n.t('External PostgreSQL Database', { ns: NAMESPACE }),
      icon: DatabaseOutlined,
      DataSourceSettingsForm: ConfigurationForm,
      // Enable collection creation
      allowCollectionCreate: true,
      // Allow collection deletion
      allowCollectionDeletion: true,
      // Enable field configuration
      disabledConfigureFields: false,
      // Enable add fields
      disableAddFields: false,
      // Override collection list request to exclude 'category' appends
      // This prevents "Association 'category' not found" error
      collectionListParams: (dataSourceKey) => ({
        pageSize: 50,
        sort: 'sort',
        filter: {
          'hidden.$isFalsy': true,
        },
        appends: ['fields'], // Only append 'fields', NOT 'category'
      }),
      // CRITICAL: Use custom AddCollection component
      AddCollection: PostgresAddCollection,
    };
    
    console.log('[PostgreSQL DataSource] AddCollection in options:', registrationOptions.AddCollection);

    console.log('[PostgreSQL DataSource] Registration options:', registrationOptions);

    // Register PostgreSQL external datasource type
    // Check if method exists (different API versions may have different methods)
    if (typeof dsManagerPlugin.registerDataSourceType === 'function') {
      console.log('[PostgreSQL DataSource] Using registerDataSourceType');
      dsManagerPlugin.registerDataSourceType(DATA_SOURCE_TYPE, registrationOptions);
    } else if (typeof dsManagerPlugin.registerType === 'function') {
      console.log('[PostgreSQL DataSource] Using registerType');
      dsManagerPlugin.registerType(DATA_SOURCE_TYPE, registrationOptions);
    } else {
      console.error('[PostgreSQL DataSource] No registration method found on data source manager');
      console.error('[PostgreSQL DataSource] Available methods:', Object.keys(dsManagerPlugin));
      return;
    }

    // Verify registration
    if (dsManagerPlugin.types) {
      const registered = dsManagerPlugin.types.get(DATA_SOURCE_TYPE);
      console.log('[PostgreSQL DataSource] Registered type:', registered);
      console.log('[PostgreSQL DataSource] DataSourceSettingsForm from registered:', registered?.DataSourceSettingsForm);
    }

    console.log('[PostgreSQL DataSource] Client plugin loaded successfully with manual collection support');
  }
}

// Ensure both named and default export for compatibility
export default PluginDataSourcePostgresClient;
export { PluginDataSourcePostgresClient };
