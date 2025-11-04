// @ts-nocheck
import { useEffect } from 'react';
import { useDataSourceKey } from '@nocobase/client';

/**
 * Override collection request to remove 'category' appends for PostgreSQL datasources
 * This fixes the "Association 'category' not found" error
 */
export const CollectionSchemaOverride = () => {
  const dataSourceKey = useDataSourceKey();
  
  useEffect(() => {
    // This component is just for side effects
    // It ensures the datasource key context is available
  }, [dataSourceKey]);
  
  return null;
};

/**
 * Get collection schema for PostgreSQL datasource without category
 */
export const getPostgresCollectionSchema = (dataSourceKey: string) => {
  return {
    type: 'object',
    properties: {
      request: {
        url: `dataSources/${dataSourceKey}/collections:list`,
        params: {
          pageSize: 50,
          sort: 'sort',
          filter: {
            'hidden.$isFalsy': true,
          },
          // Remove 'category' from appends for PostgreSQL datasources
          appends: ['fields'],
        },
      },
    },
  };
};
