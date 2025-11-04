// @ts-nocheck
import { CollectionManager } from '@nocobase/data-source-manager';
import { Collection } from '@nocobase/data-source-manager';

export class PostgresCollectionManager extends CollectionManager {
  /**
   * Get pgPool from dataSource
   */
  private get pgPool(): any {
    return (this.dataSource as any)?.pgPool;
  }

  /**
   * Create a new table in PostgreSQL database
   */
  async createTable(collectionOptions: any): Promise<void> {
    if (!this.pgPool) {
      throw new Error('[PostgreSQL CollectionManager] No connection pool available');
    }

    try {
      const schema = this.dataSource.options.schema || 'public';
      const tableName = collectionOptions.name;
      const fields = collectionOptions.fields || [];

      console.log(`[PostgreSQL CollectionManager] Creating table ${tableName} with ${fields.length} fields`);

      // Build CREATE TABLE statement
      const columnDefinitions: string[] = [];
      const primaryKeys: string[] = [];

      // Add default fields if requested
      if (collectionOptions.autoGenId !== false) {
        columnDefinitions.push('id SERIAL PRIMARY KEY');
      }

      // System field names to skip (will be added separately)
      const systemFields = new Set(['id', 'createdAt', 'createdBy', 'updatedAt', 'updatedBy']);
      
      // Add custom fields
      fields.forEach((field: any) => {
        // Skip system fields - they will be added separately based on options
        if (systemFields.has(field.name)) {
          console.log(`[PostgreSQL CollectionManager] Skipping system field: ${field.name}`);
          return;
        }

        const columnDef = this.buildColumnDefinition(field);
        if (columnDef) {
          columnDefinitions.push(columnDef);
          if (field.primaryKey) {
            primaryKeys.push(field.name);
          }
        }
      });

      // Add timestamp fields if requested
      if (collectionOptions.createdAt !== false) {
        columnDefinitions.push('created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP');
      }
      if (collectionOptions.updatedAt !== false) {
        columnDefinitions.push('updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP');
      }
      if (collectionOptions.createdBy !== false) {
        columnDefinitions.push('created_by_id INTEGER');
      }
      if (collectionOptions.updatedBy !== false) {
        columnDefinitions.push('updated_by_id INTEGER');
      }

      const createTableSQL = `
        CREATE TABLE "${schema}"."${tableName}" (
          ${columnDefinitions.join(',\n          ')}
        );
      `;

      console.log(`[PostgreSQL CollectionManager] SQL:`, createTableSQL);

      await this.pgPool.query(createTableSQL);

      // Create update trigger for updated_at
      if (collectionOptions.updatedAt !== false) {
        const triggerSQL = `
          CREATE OR REPLACE FUNCTION update_${tableName}_updated_at()
          RETURNS TRIGGER AS $$
          BEGIN
            NEW.updated_at = CURRENT_TIMESTAMP;
            RETURN NEW;
          END;
          $$ LANGUAGE plpgsql;

          CREATE TRIGGER trigger_${tableName}_updated_at
          BEFORE UPDATE ON "${schema}"."${tableName}"
          FOR EACH ROW
          EXECUTE FUNCTION update_${tableName}_updated_at();
        `;
        await this.pgPool.query(triggerSQL);
      }

      console.log(`[PostgreSQL CollectionManager] Table ${tableName} created successfully`);
    } catch (error: any) {
      console.error(`[PostgreSQL CollectionManager] Error creating table:`, error.message);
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

    const pgType = this.mapTypeToPgType(type);
    let definition = `"${name}" ${pgType}`;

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
   * Map NocoBase field type to PostgreSQL type
   */
  private mapTypeToPgType(type: string): string {
    const typeMap: Record<string, string> = {
      'string': 'VARCHAR(255)',
      'text': 'TEXT',
      'integer': 'INTEGER',
      'bigInt': 'BIGINT',
      'float': 'REAL',
      'double': 'DOUBLE PRECISION',
      'decimal': 'NUMERIC',
      'boolean': 'BOOLEAN',
      'date': 'TIMESTAMP',
      'time': 'TIME',
      'json': 'JSON',
      'jsonb': 'JSONB',
      'uuid': 'UUID',
    };

    return typeMap[type] || 'VARCHAR(255)';
  }

  /**
   * Drop a table from PostgreSQL database
   */
  async dropTable(tableName: string): Promise<void> {
    if (!this.pgPool) {
      throw new Error('[PostgreSQL CollectionManager] No connection pool available');
    }

    try {
      const schema = this.dataSource.options.schema || 'public';
      const dropSQL = `DROP TABLE IF EXISTS "${schema}"."${tableName}" CASCADE;`;
      
      await this.pgPool.query(dropSQL);
      console.log(`[PostgreSQL CollectionManager] Table ${tableName} dropped successfully`);
    } catch (error: any) {
      console.error(`[PostgreSQL CollectionManager] Error dropping table:`, error.message);
      throw error;
    }
  }

  /**
   * Discover tables from PostgreSQL database
   */
  async discoverTables(): Promise<string[]> {
    if (!this.pgPool) {
      console.warn('[PostgreSQL CollectionManager] No connection pool available');
      return [];
    }

    try {
      const schema = this.dataSource.options.schema || 'public';
      
      const query = `
        SELECT table_name
        FROM information_schema.tables
        WHERE table_schema = $1
        AND table_type = 'BASE TABLE'
        ORDER BY table_name;
      `;

      const result = await this.pgPool.query(query, [schema]);
      const tableNames = result.rows.map((row: any) => row.table_name);
      
      console.log(`[PostgreSQL CollectionManager] Discovered ${tableNames.length} tables`);
      return tableNames;
    } catch (error: any) {
      console.error('[PostgreSQL CollectionManager] Error discovering tables:', error.message);
      return [];
    }
  }

  /**
   * Discover columns for a specific table
   */
  async discoverColumns(tableName: string): Promise<any[]> {
    if (!this.pgPool) {
      return [];
    }

    try {
      const schema = this.dataSource.options.schema || 'public';
      
      const query = `
        SELECT 
          column_name,
          data_type,
          is_nullable,
          column_default,
          character_maximum_length,
          numeric_precision,
          numeric_scale
        FROM information_schema.columns
        WHERE table_schema = $1
        AND table_name = $2
        ORDER BY ordinal_position;
      `;

      const result = await this.pgPool.query(query, [schema, tableName]);
      return result.rows;
    } catch (error: any) {
      console.error(`[PostgreSQL CollectionManager] Error discovering columns for ${tableName}:`, error.message);
      return [];
    }
  }

  /**
   * Map PostgreSQL data type to NocoBase field type
   */
  private mapDataType(pgType: string, maxLength?: number): string {
    const typeMap: Record<string, string> = {
      'integer': 'integer',
      'bigint': 'bigInt',
      'smallint': 'integer',
      'numeric': 'decimal',
      'decimal': 'decimal',
      'real': 'float',
      'double precision': 'double',
      'character varying': 'string',
      'varchar': 'string',
      'character': 'string',
      'char': 'string',
      'text': 'text',
      'boolean': 'boolean',
      'date': 'date',
      'timestamp': 'date',
      'timestamp with time zone': 'date',
      'timestamp without time zone': 'date',
      'time': 'time',
      'json': 'json',
      'jsonb': 'jsonb',
      'uuid': 'uuid',
    };

    return typeMap[pgType.toLowerCase()] || 'string';
  }

  /**
   * Sync collections from PostgreSQL database
   * @param persistToDatabase - If true, save discovered collections to NocoBase database
   */
  async syncFromDatabase(persistToDatabase: boolean = false): Promise<void> {
    console.log('[PostgreSQL CollectionManager] Starting sync from database');
    
    const tables = await this.discoverTables();
    const dataSourceKey = (this.dataSource as any)?.name || (this.dataSource as any)?.options?.key;
    
    for (const tableName of tables) {
      try {
        const columns = await this.discoverColumns(tableName);
        
        // Check if collection already exists
        if (this.hasCollection(tableName)) {
          console.log(`[PostgreSQL CollectionManager] Collection ${tableName} already exists, skipping`);
          continue;
        }

        // Define collection
        const fields = columns.map(col => ({
          name: col.column_name,
          type: this.mapDataType(col.data_type, col.character_maximum_length),
          allowNull: col.is_nullable === 'YES',
          defaultValue: col.column_default,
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

        console.log(`[PostgreSQL CollectionManager] Synced collection: ${tableName} with ${fields.length} fields`);

        // Persist to NocoBase database if requested
        if (persistToDatabase && dataSourceKey) {
          await this.persistCollectionToDatabase(dataSourceKey, tableName, collectionOptions);
        }
      } catch (error: any) {
        console.error(`[PostgreSQL CollectionManager] Error syncing table ${tableName}:`, error.message);
      }
    }
    
    console.log(`[PostgreSQL CollectionManager] Sync completed, ${tables.length} collections processed`);
  }

  /**
   * Persist a collection definition to NocoBase database
   */
  private async persistCollectionToDatabase(dataSourceKey: string, collectionName: string, options: any): Promise<void> {
    try {
      // Access the main NocoBase database through the app
      const app = (this.dataSource as any)?.app;
      if (!app || !app.db) {
        console.warn('[PostgreSQL CollectionManager] Cannot persist collection - app.db not available');
        return;
      }

      const db = app.db;
      const repo = db.getRepository('dataSourcesCollections');
      
      if (!repo) {
        console.warn('[PostgreSQL CollectionManager] dataSourcesCollections repository not found');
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
        console.log(`[PostgreSQL CollectionManager] Collection ${collectionName} already persisted to database`);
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

      console.log(`[PostgreSQL CollectionManager] ✅ Persisted collection ${collectionName} to NocoBase database`);
    } catch (error: any) {
      console.error(`[PostgreSQL CollectionManager] Error persisting collection ${collectionName}:`, error.message);
    }
  }

  /**
   * Override sync to prevent direct database operations
   */
  async sync() {
    // For external databases, we don't directly sync schema
    // Instead, we discover and map existing tables
    console.log('[PostgreSQL CollectionManager] Sync called - external database tables are readonly');
    return;
  }
}
