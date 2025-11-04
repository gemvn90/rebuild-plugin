// @ts-nocheck
import { Plugin } from '@nocobase/server';
import { MSSQLDataSource } from './mssql-datasource';
import { DATA_SOURCE_TYPE } from '../constants';

export class PluginDataSourceMSSQLServer extends Plugin {
  async afterAdd() {}

  async beforeLoad() {
    // Register the MSSQL data source type BEFORE load
    // This ensures type is available when existing datasources are loaded
    this.app.dataSourceManager.registerDataSourceType(DATA_SOURCE_TYPE, MSSQLDataSource);
    console.log('[MSSQL DataSource] Type registered in beforeLoad:', DATA_SOURCE_TYPE);
  }

  async load() {
    const self = this;

    // Middleware to filter unsupported params BEFORE action is processed
    this.app.resourceManager.use(async (ctx, next) => {
      if (ctx.action) {
        const { resourceName, actionName, params } = ctx.action;
        
        // Intercept dataSources.collections:list
        if (resourceName === 'dataSources.collections' && actionName === 'list') {
          const { associatedIndex: dataSourceKey } = params;
          
          if (dataSourceKey) {
            const dataSource = self.app.dataSourceManager.dataSources.get(dataSourceKey);
            
            // Only for MSSQL datasources
            if (dataSource && dataSource instanceof MSSQLDataSource) {
              // Filter out 'category' from appends (association doesn't exist)
              if (params.appends && Array.isArray(params.appends)) {
                params.appends = params.appends.filter(item => item !== 'category');
                console.log('[MSSQL Plugin] Filtered appends:', params.appends);
              }
              
              // Remove 'hidden' filter (column doesn't exist in external datasources)
              if (params.filter && params.filter.hidden) {
                delete params.filter.hidden;
                console.log('[MSSQL Plugin] Removed hidden filter');
              }
              
              // Remove 'sort' parameter (column doesn't exist in external datasources)
              if (params.sort) {
                delete params.sort;
                console.log('[MSSQL Plugin] Removed sort parameter');
              }
            }
          }
        }
      }
      
      await next();
    }, { tag: 'mssql-filter-params', before: 'dataSourceManager' });

    // Register custom action handlers for MSSQL datasource collections
    // Use middleware approach to intercept create/destroy/update actions
    this.app.resourcer.use(async (ctx, next) => {
      // Log ALL requests to see what's being called
      if (ctx.action) {
        const { resourceName, actionName, params } = ctx.action;
        
        if (resourceName === 'dataSources.collections') {
          console.log('[MSSQL Plugin] Intercepted request:', {
            resourceName,
            actionName,
            dataSourceKey: params?.associatedIndex,
            hasDataSource: !!self.app.dataSourceManager.dataSources.get(params?.associatedIndex),
          });
          
          const { associatedIndex: dataSourceKey } = params;
          
          if (dataSourceKey) {
            const dataSource = self.app.dataSourceManager.dataSources.get(dataSourceKey);
            
            // Only handle MSSQL datasources
            if (dataSource && dataSource instanceof MSSQLDataSource) {
              console.log('[MSSQL Plugin] This is a MSSQL datasource, handling action:', actionName);
              
              if (actionName === 'create') {
                console.log('[MSSQL Plugin] Handling collection creation for datasource:', dataSourceKey);
                await self.handleCollectionCreate(ctx, dataSource);
                return; // Don't call next() - we handled it
              }
              
              if (actionName === 'destroy') {
                const { filterByTk } = params;
                if (filterByTk) {
                  console.log('[MSSQL Plugin] Handling collection deletion for datasource:', dataSourceKey);
                  await self.handleCollectionDestroy(ctx, dataSource);
                  return; // Don't call next() - we handled it
                }
              }

              // Handle update action - persist field mappings
              if (actionName === 'update') {
                const { filterByTk, values } = params;
                if (filterByTk && values) {
                  console.log('[MSSQL Plugin] Handling collection update (field mapping) for:', filterByTk);
                  await self.handleCollectionUpdate(ctx, dataSource, dataSourceKey);
                  return;
                }
              }
            }
          }
        }
      }
      
      await next();
    }, { tag: 'mssql-collection-actions', before: 'dataSourceManager' });

    console.log('[MSSQL DataSource] Server plugin loaded successfully with manual collection support');
  }

  async handleCollectionCreate(ctx: any, dataSource: MSSQLDataSource) {
    try {
      const { values } = ctx.action.params;
      const { associatedIndex: dataSourceKey } = ctx.action.params;
      const collectionManager = dataSource.collectionManager as any;
      
      console.log('[MSSQL Plugin] Creating collection:', values);
      
      // Create table in MSSQL database
      await collectionManager.createTable(values);
      
      // Define collection in collection manager
      collectionManager.defineCollection({
        name: values.name,
        title: values.title,
        description: values.description,
        fields: values.fields || [],
        options: {
          ...values,
          from: 'manual',
        },
      });
      
      // Save collection metadata to NocoBase database
      const collectionRecord = await ctx.db.getRepository('dataSourcesCollections').create({
        values: {
          name: values.name,
          dataSourceKey: dataSourceKey,
          options: values,
        },
      });
      
      // Get the created collection
      const collection = collectionManager.getCollection(values.name);
      
      ctx.body = {
        ...collectionRecord.toJSON(),
        fields: collection?.getFields()?.map((field: any) => field.options) || [],
      };
      
      console.log('[MSSQL Plugin] Collection created successfully:', values.name);
    } catch (error: any) {
      console.error('[MSSQL Plugin] Error creating collection:', error);
      ctx.throw(500, error.message || 'Failed to create collection');
    }
  }

  async handleCollectionDestroy(ctx: any, dataSource: MSSQLDataSource) {
    try {
      const { filterByTk, associatedIndex: dataSourceKey } = ctx.action.params;
      const collectionManager = dataSource.collectionManager as any;
      
      console.log('[MSSQL Plugin] Destroying collection:', filterByTk);
      
      // Drop table from MSSQL database
      await collectionManager.dropTable(filterByTk);
      
      // Remove collection from collection manager
      if (collectionManager.hasCollection(filterByTk)) {
        collectionManager.removeCollection(filterByTk);
      }
      
      // Remove collection metadata from NocoBase database
      await ctx.db.getRepository('dataSourcesCollections').destroy({
        filter: {
          name: filterByTk,
          dataSourceKey: dataSourceKey,
        },
      });
      
      ctx.body = { success: true };
      
      console.log('[MSSQL Plugin] Collection destroyed successfully:', filterByTk);
    } catch (error: any) {
      console.error('[MSSQL Plugin] Error destroying collection:', error);
      ctx.throw(500, error.message || 'Failed to destroy collection');
    }
  }

  async handleCollectionUpdate(ctx: any, dataSource: MSSQLDataSource, dataSourceKey: string) {
    try {
      const { filterByTk: collectionName, values } = ctx.action.params;
      const collectionManager = dataSource.collectionManager as any;
      
      console.log('[MSSQL Plugin] Updating collection:', collectionName, 'with values:', values);
      
      // Get the collection
      const collection = collectionManager.getCollection(collectionName);
      
      if (!collection) {
        ctx.throw(404, `Collection ${collectionName} not found`);
        return;
      }

      // Check if this is a newly discovered collection being configured
      const isExternalCollection = collection.options?.from === 'external' && collection.options?.introspected === true;

      if (isExternalCollection) {
        console.log('[MSSQL Plugin] This is an external/discovered collection being configured');
        
        // Persist to NocoBase database if not already persisted
        const repo = ctx.db.getRepository('dataSourcesCollections');
        const existing = await repo.findOne({
          filter: {
            name: collectionName,
            dataSourceKey: dataSourceKey,
          },
        });

        const collectionOptions = {
          name: collectionName,
          title: values.title || collectionName,
          fields: values.fields || collection.fields.map((f: any) => f.options),
          ...collection.options,
          ...values,
        };

        if (!existing) {
          // Create new record
          const record = await repo.create({
            values: {
              name: collectionName,
              dataSourceKey: dataSourceKey,
              options: collectionOptions,
            },
          });

          console.log('[MSSQL Plugin] ✅ Persisted discovered collection to database:', collectionName);
          
          ctx.body = {
            ...record.toJSON(),
            fields: collection.getFields()?.map((field: any) => field.options) || [],
          };
        } else {
          // Update existing record
          await existing.update(collectionOptions);
          await existing.save();
          
          console.log('[MSSQL Plugin] ✅ Updated collection in database:', collectionName);
          
          ctx.body = {
            ...existing.toJSON(),
            fields: collection.getFields()?.map((field: any) => field.options) || [],
          };
        }
      } else {
        // For manual collections, use default update behavior
        await next();
      }
      
    } catch (error: any) {
      console.error('[MSSQL Plugin] Error updating collection:', error);
      ctx.throw(500, error.message || 'Failed to update collection');
    }
  }

  async install() {}

  async afterEnable() {}

  async afterDisable() {}

  async remove() {}
}

export default PluginDataSourceMSSQLServer;
export { PluginDataSourceMSSQLServer };
