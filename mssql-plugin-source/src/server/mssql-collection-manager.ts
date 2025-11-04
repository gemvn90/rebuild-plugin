// @ts-nocheck
import { CollectionManager } from '@nocobase/data-source-manager';
import { Collection } from '@nocobase/data-source-manager';

export class MSSQLCollectionManager extends CollectionManager {
  /**
   * Get pool from dataSource
   */
  private get pool(): any {
    return (this.dataSource as any)?.pool;
  }

  /**
   * Create a new table in MSSQL database
   */
  async createTable(collectionOptions: any): Promise<void> {
    if (!this.pool) {
      throw new Error('[MSSQL CollectionManager] No connection pool available');
    }

    try {
      const database = this.dataSource.options.database || 'master';
      const tableName = collectionOptions.name;
      const fields = collectionOptions.fields || [];

      console.log(`[MSSQL CollectionManager] Creating table ${tableName} with ${fields.length} fields`);

      // Build CREATE TABLE statement
      const columnDefinitions: string[] = [];

      // Add default fields if requested
      if (collectionOptions.autoGenId !== false) {
        columnDefinitions.push('[id] INT IDENTITY(1,1) PRIMARY KEY');
      }

      // System field names to skip (will be added separately)
      const systemFields = new Set(['id', 'createdAt', 'createdBy', 'updatedAt', 'updatedBy']);
      
      // Add custom fields
      fields.forEach((field: any) => {
        // Skip system fields - they will be added separately based on options
        if (systemFields.has(field.name)) {
          console.log(`[MSSQL CollectionManager] Skipping system field: ${field.name}`);
          return;
        }

        const columnDef = this.buildColumnDefinition(field);
        if (columnDef) {
          columnDefinitions.push(columnDef);
        }
      });

      // Add timestamp fields if requested
      if (collectionOptions.createdAt !== false) {
        columnDefinitions.push('[created_at] DATETIME2 DEFAULT GETDATE()');
      }
      if (collectionOptions.updatedAt !== false) {
        columnDefinitions.push('[updated_at] DATETIME2 DEFAULT GETDATE()');
      }
      if (collectionOptions.createdBy !== false) {
        columnDefinitions.push('[created_by_id] INT');
      }
      if (collectionOptions.updatedBy !== false) {
        columnDefinitions.push('[updated_by_id] INT');
      }

      const createTableSQL = `
        CREATE TABLE [${database}].[dbo].[${tableName}] (
          ${columnDefinitions.join(',\n          ')}
        );
      `;

      console.log(`[MSSQL CollectionManager] SQL:`, createTableSQL);

      await this.pool.request().query(createTableSQL);

      // Create trigger for updated_at
      if (collectionOptions.updatedAt !== false) {
        const triggerSQL = `
          CREATE TRIGGER [dbo].[trigger_${tableName}_updated_at]
          ON [${database}].[dbo].[${tableName}]
          AFTER UPDATE
          AS
          BEGIN
            SET NOCOUNT ON;
            UPDATE [${database}].[dbo].[${tableName}]
            SET [updated_at] = GETDATE()
            WHERE [id] IN (SELECT [id] FROM inserted);
          END;
        `;
        await this.pool.request().query(triggerSQL);
      }

      console.log(`[MSSQL CollectionManager] Table ${tableName} created successfully`);
    } catch (error: any) {
      console.error(`[MSSQL CollectionManager] Error creating table:`, error.message);
      throw error;
    }
  }

  /**
   * Build column definition from field config
   */
  private buildColumnDefinition(field: any): string | null {
    const { name, type, allowNull = true, defaultValue, unique } = field;

    if (!name || !type) {
      return null;
    }

    const mssqlType = this.mapTypeToMssqlType(type);
    let definition = `[${name}] ${mssqlType}`;

    if (!allowNull) {
      definition += ' NOT NULL';
    }

    if (defaultValue !== undefined) {
      if (typeof defaultValue === 'string') {
        definition += ` DEFAULT '${defaultValue}'`;
      } else {
        definition += ` DEFAULT ${defaultValue}`;
      }
    }

    if (unique) {
      definition += ' UNIQUE';
    }

    return definition;
  }

  /**
   * Map NocoBase field type to MSSQL type
   */
  private mapTypeToMssqlType(type: string): string {
    const typeMap: Record<string, string> = {
      'string': 'NVARCHAR(255)',
      'text': 'NVARCHAR(MAX)',
      'integer': 'INT',
      'bigInt': 'BIGINT',
      'float': 'FLOAT',
      'double': 'FLOAT',
      'decimal': 'DECIMAL(18,2)',
      'boolean': 'BIT',
      'date': 'DATETIME2',
      'time': 'TIME',
      'json': 'NVARCHAR(MAX)',
      'jsonb': 'NVARCHAR(MAX)',
      'uuid': 'UNIQUEIDENTIFIER',
    };

    return typeMap[type] || 'NVARCHAR(255)';
  }

  /**
   * Drop a table from MSSQL database
   */
  async dropTable(tableName: string): Promise<void> {
    if (!this.pool) {
      throw new Error('[MSSQL CollectionManager] No connection pool available');
    }

    try {
      const database = this.dataSource.options.database || 'master';
      
      // Drop trigger first if exists
      const dropTriggerSQL = `
        IF EXISTS (SELECT * FROM sys.triggers WHERE name = 'trigger_${tableName}_updated_at')
        DROP TRIGGER [dbo].[trigger_${tableName}_updated_at];
      `;
      await this.pool.request().query(dropTriggerSQL);
      
      // Drop table
      const dropSQL = `
        IF EXISTS (SELECT * FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = '${tableName}')
        DROP TABLE [${database}].[dbo].[${tableName}];
      `;
      
      await this.pool.request().query(dropSQL);
      console.log(`[MSSQL CollectionManager] Table ${tableName} dropped successfully`);
    } catch (error: any) {
      console.error(`[MSSQL CollectionManager] Error dropping table:`, error.message);
      throw error;
    }
  }

  /**
   * Discover tables from MSSQL database
   */
  async discoverTables(): Promise<string[]> {
    if (!this.pool) {
      console.warn('[MSSQL CollectionManager] No connection pool available');
      return [];
    }

    try {
      const database = this.dataSource.options.database || 'master';
      
      const query = `
        SELECT TABLE_NAME
        FROM INFORMATION_SCHEMA.TABLES
        WHERE TABLE_TYPE = 'BASE TABLE'
        AND TABLE_CATALOG = '${database}'
        ORDER BY TABLE_NAME;
      `;

      const result = await this.pool.request().query(query);
      const tableNames = result.recordset.map((row: any) => row.TABLE_NAME);
      
      console.log(`[MSSQL CollectionManager] Discovered ${tableNames.length} tables`);
      return tableNames;
    } catch (error: any) {
      console.error('[MSSQL CollectionManager] Error discovering tables:', error.message);
      return [];
    }
  }

  /**
   * Discover columns for a specific table
   */
  async discoverColumns(tableName: string): Promise<any[]> {
    if (!this.pool) {
      return [];
    }

    try {
      const database = this.dataSource.options.database || 'master';
      
      const query = `
        SELECT 
          COLUMN_NAME,
          DATA_TYPE,
          IS_NULLABLE,
          COLUMN_DEFAULT,
          CHARACTER_MAXIMUM_LENGTH,
          NUMERIC_PRECISION,
          NUMERIC_SCALE
        FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_CATALOG = '${database}'
        AND TABLE_NAME = '${tableName}'
        ORDER BY ORDINAL_POSITION;
      `;

      const result = await this.pool.request().query(query);
      return result.recordset;
    } catch (error: any) {
      console.error(`[MSSQL CollectionManager] Error discovering columns for ${tableName}:`, error.message);
      return [];
    }
  }

  /**
   * Map MSSQL data type to NocoBase field type
   */
  private mapDataType(mssqlType: string, maxLength?: number): string {
    const typeMap: Record<string, string> = {
      'int': 'integer',
      'bigint': 'bigInt',
      'smallint': 'integer',
      'tinyint': 'integer',
      'decimal': 'decimal',
      'numeric': 'decimal',
      'money': 'decimal',
      'smallmoney': 'decimal',
      'float': 'float',
      'real': 'float',
      'varchar': 'string',
      'nvarchar': 'string',
      'char': 'string',
      'nchar': 'string',
      'text': 'text',
      'ntext': 'text',
      'bit': 'boolean',
      'date': 'date',
      'datetime': 'date',
      'datetime2': 'date',
      'smalldatetime': 'date',
      'time': 'time',
      'uniqueidentifier': 'uuid',
    };

    return typeMap[mssqlType.toLowerCase()] || 'string';
  }

  /**
   * Sync collections from MSSQL database
   * @param persistToDatabase - If true, save discovered collections to NocoBase database
   */
  async syncFromDatabase(persistToDatabase: boolean = false): Promise<void> {
    console.log('[MSSQL CollectionManager] Starting sync from database');
    
    const tables = await this.discoverTables();
    const dataSourceKey = (this.dataSource as any)?.name || (this.dataSource as any)?.options?.key;
    
    for (const tableName of tables) {
      try {
        const columns = await this.discoverColumns(tableName);
        
        // Check if collection already exists
        if (this.hasCollection(tableName)) {
          console.log(`[MSSQL CollectionManager] Collection ${tableName} already exists, skipping`);
          continue;
        }

        // Define collection
        const fields = columns.map(col => ({
          name: col.COLUMN_NAME,
          type: this.mapDataType(col.DATA_TYPE, col.CHARACTER_MAXIMUM_LENGTH),
          allowNull: col.IS_NULLABLE === 'YES',
          defaultValue: col.COLUMN_DEFAULT,
        }));

        const collectionOptions = {
          name: tableName,
          fields,
          // Mark as external/discovered
          from: 'external',
          introspected: true,
        };

        this.defineCollection({
          name: tableName,
          fields,
          options: collectionOptions,
        });

        console.log(`[MSSQL CollectionManager] Synced collection: ${tableName} with ${fields.length} fields`);

        // Persist to NocoBase database if requested
        if (persistToDatabase && dataSourceKey) {
          await this.persistCollectionToDatabase(dataSourceKey, tableName, collectionOptions);
        }
      } catch (error: any) {
        console.error(`[MSSQL CollectionManager] Error syncing table ${tableName}:`, error.message);
      }
    }
    
    console.log(`[MSSQL CollectionManager] Sync completed, ${tables.length} collections processed`);
  }

  /**
   * Persist a collection definition to NocoBase database
   */
  private async persistCollectionToDatabase(dataSourceKey: string, collectionName: string, options: any): Promise<void> {
    try {
      // Access the main NocoBase database through the app
      const app = (this.dataSource as any)?.app;
      if (!app || !app.db) {
        console.warn('[MSSQL CollectionManager] Cannot persist collection - app.db not available');
        return;
      }

      const db = app.db;
      const repo = db.getRepository('dataSourcesCollections');
      
      if (!repo) {
        console.warn('[MSSQL CollectionManager] dataSourcesCollections repository not found');
        return;
      }

      // Check if already persisted
      const existing = await repo.findOne({
        filter: {
          name: collectionName,
          dataSourceKey: dataSourceKey,
        },
      });

      if (existing) {
        console.log(`[MSSQL CollectionManager] Collection ${collectionName} already persisted to database`);
        return;
      }

      // Create new record
      await repo.create({
        values: {
          name: collectionName,
          dataSourceKey: dataSourceKey,
          options: options,
        },
      });

      console.log(`[MSSQL CollectionManager] ✅ Persisted collection ${collectionName} to NocoBase database`);
    } catch (error: any) {
      console.error(`[MSSQL CollectionManager] Error persisting collection ${collectionName}:`, error.message);
    }
  }

  /**
   * Override sync to prevent direct database operations
   */
  async sync() {
    // For external databases, we don't directly sync schema
    // Instead, we discover and map existing tables
    console.log('[MSSQL CollectionManager] Sync called - external database tables are readonly');
    return;
  }
}
