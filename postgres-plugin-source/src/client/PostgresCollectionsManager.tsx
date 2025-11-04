// @ts-nocheck
import React, { useMemo } from 'react';
import { ISchema } from '@formily/react';
import { uid } from '@formily/shared';
import { SchemaComponent, usePlugin } from '@nocobase/client';
import { useLocation } from 'react-router-dom';
import PluginDataSourcePostgresClient from './index';

/**
 * Override collection schema to remove 'category' appends for PostgreSQL datasources
 * This fixes the "Association 'category' not found" error
 */
export const usePostgresCollectionSchema = (dataSourceKey: string): ISchema => {
  return useMemo(() => {
    return {
      type: 'object',
      properties: {
        [uid()]: {
          type: 'void',
          'x-collection': 'dataSources',
          'x-decorator': 'ResourceActionProvider',
          'x-decorator-props': {
            collection: {
              name: 'database-' + uid(),
              filterTargetKey: 'name',
              targetKey: 'name',
              sortable: true,
            },
            dragSort: false,
            request: {
              url: `dataSources/${dataSourceKey}/collections:list`,
              params: {
                pageSize: 50,
                sort: 'sort',
                filter: {
                  'hidden.$isFalsy': true,
                },
                // CRITICAL: Do NOT append 'category' for PostgreSQL datasources
                // Only append 'fields' to avoid "Association 'category' not found" error
                appends: ['fields'],
              },
            },
          },
          properties: {
            tabs: {
              type: 'void',
              'x-component': 'ConfigurationTabs',
            },
          },
        },
      },
    };
  }, [dataSourceKey]);
};

/**
 * PostgreSQL Collection Manager Component
 * Wraps the default collection manager with custom schema
 */
export const PostgresCollectionManager: React.FC = () => {
  const plugin = usePlugin(PluginDataSourcePostgresClient);
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const dataSourceKey = searchParams.get('key');
  
  const schema = usePostgresCollectionSchema(dataSourceKey);
  
  if (!dataSourceKey) {
    return null;
  }
  
  return (
    <SchemaComponent schema={schema} />
  );
};
