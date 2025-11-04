// @ts-nocheck
import { DataSource } from '@nocobase/data-source-manager';
import { PostgresCollectionManager } from './postgres-collection-manager';

export class PostgresDataSource extends DataSource {
  private pgPool: any;
  private isClosed: boolean = false;

  static async testConnection(options: any): Promise<boolean> {
    const { host, port, database, username, password, schema, ssl } = options;
    
    console.log('[PostgreSQL DataSource] Testing connection with config:', {
      host,
      port,
      database,
      schema,
      ssl: !!ssl,
    });

    try {
      // Try to create a test connection using pg module
      const { Client } = require('pg');
      const client = new Client({
        host,
        port: parseInt(port) || 5432,
        database,
        user: username,
        password,
        ssl: ssl ? { rejectUnauthorized: false } : false,
      });

      await client.connect();
      await client.query('SELECT 1');
      await client.end();

      console.log('[PostgreSQL DataSource] Connection test successful');
      return true;
    } catch (error: any) {
      console.error('[PostgreSQL DataSource] Connection test failed:', error.message);
      throw error;
    }
  }

  createCollectionManager(options?: any) {
    return new PostgresCollectionManager({
      ...options,
      dataSource: this,
    });
  }

  async load(options: any = {}) {
    const { host, port, database, username, password, schema, ssl, autoDiscover } = this.options;
    
    console.log('[PostgreSQL DataSource] Loading with config:', {
      host,
      port,
      database,
      schema,
      ssl: !!ssl,
      autoDiscover: !!autoDiscover,
    });

    try {
      // Create connection pool
      const { Pool } = require('pg');
      this.pgPool = new Pool({
        host,
        port: parseInt(port) || 5432,
        database,
        user: username,
        password,
        ssl: ssl ? { rejectUnauthorized: false } : false,
        max: 10,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 10000,
      });

      // Test connection
      await this.pgPool.query('SELECT 1');
      console.log('[PostgreSQL DataSource] Connection pool established');

      // Auto-discover tables if enabled
      if (autoDiscover !== false) {
        console.log('[PostgreSQL DataSource] Auto-discovering tables...');
        const collectionManager = this.collectionManager as PostgresCollectionManager;
        await collectionManager.syncFromDatabase();
      }

      console.log('[PostgreSQL DataSource] Load completed');
    } catch (error: any) {
      console.error('[PostgreSQL DataSource] Load failed:', error.message);
      throw error;
    }
  }

  async close() {
    if (this.pgPool && !this.isClosed) {
      try {
        this.isClosed = true;
        await this.pgPool.end();
        this.pgPool = null;
        console.log('[PostgreSQL DataSource] Connection pool closed');
      } catch (error: any) {
        console.error('[PostgreSQL DataSource] Error closing pool:', error.message);
      }
    }
  }
}
