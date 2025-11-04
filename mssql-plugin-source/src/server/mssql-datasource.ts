// @ts-nocheck
import { DataSource } from '@nocobase/data-source-manager';
import { MSSQLCollectionManager } from './mssql-collection-manager';

export class MSSQLDataSource extends DataSource {
  private pool: any;
  private isClosed: boolean = false;

  static async testConnection(options: any): Promise<boolean> {
    const { 
      host, 
      port, 
      database, 
      username, 
      password, 
      instance,
      useWindowsAuth,
      domain,
      encrypt, 
      trustServerCertificate,
      connectionTimeout,
      requestTimeout
    } = options;
    
    console.log('[MSSQL DataSource] Testing connection with config:', {
      host,
      port,
      database,
      instance,
      useWindowsAuth,
      domain,
      encrypt: !!encrypt,
      trustServerCertificate: !!trustServerCertificate,
    });

    try {
      // Try to create a test connection using mssql module
      const sql = require('mssql');
      
      const config: any = {
        server: host,
        port: parseInt(port) || 1433,
        database,
        options: {
          encrypt: encrypt !== false, // Default to true
          trustServerCertificate: !!trustServerCertificate,
          enableArithAbort: true,
        },
        connectionTimeout: connectionTimeout || 15000,
        requestTimeout: requestTimeout || 15000,
      };

      // Add instance if provided
      if (instance) {
        config.options.instanceName = instance;
      }

      // Configure authentication
      if (useWindowsAuth) {
        // Windows Authentication
        config.authentication = {
          type: 'ntlm',
          options: {
            domain: domain || '',
            userName: username || '',
            password: password || '',
          },
        };
      } else {
        // SQL Server Authentication
        config.user = username;
        config.password = password;
      }

      const pool = await sql.connect(config);
      
      // Test query
      await pool.request().query('SELECT 1');
      
      await pool.close();

      console.log('[MSSQL DataSource] Connection test successful');
      return true;
    } catch (error: any) {
      console.error('[MSSQL DataSource] Connection test failed:', error.message);
      throw error;
    }
  }

  createCollectionManager(options?: any) {
    return new MSSQLCollectionManager({
      ...options,
      dataSource: this,
    });
  }

  async load(options: any = {}) {
    const { 
      host, 
      port, 
      database, 
      username, 
      password,
      instance,
      useWindowsAuth,
      domain,
      encrypt, 
      trustServerCertificate,
      connectionTimeout,
      requestTimeout,
      autoDiscover
    } = this.options;
    
    console.log('[MSSQL DataSource] Loading with config:', {
      host,
      port,
      database,
      instance,
      useWindowsAuth,
      encrypt: !!encrypt,
      trustServerCertificate: !!trustServerCertificate,
      autoDiscover: !!autoDiscover,
    });

    try {
      // Create connection pool
      const sql = require('mssql');
      
      const config: any = {
        server: host,
        port: parseInt(port) || 1433,
        database,
        options: {
          encrypt: encrypt !== false,
          trustServerCertificate: !!trustServerCertificate,
          enableArithAbort: true,
        },
        connectionTimeout: connectionTimeout || 15000,
        requestTimeout: requestTimeout || 15000,
        pool: {
          max: 10,
          min: 0,
          idleTimeoutMillis: 30000,
        },
      };

      if (instance) {
        config.options.instanceName = instance;
      }

      if (useWindowsAuth) {
        config.authentication = {
          type: 'ntlm',
          options: {
            domain: domain || '',
            userName: username || '',
            password: password || '',
          },
        };
      } else {
        config.user = username;
        config.password = password;
      }

      this.pool = await sql.connect(config);
      console.log('[MSSQL DataSource] Connection pool established');

      // Auto-discover tables if enabled
      if (autoDiscover !== false) {
        console.log('[MSSQL DataSource] Auto-discovering tables...');
        const collectionManager = this.collectionManager as MSSQLCollectionManager;
        await collectionManager.syncFromDatabase();
      }

      console.log('[MSSQL DataSource] Load completed');
    } catch (error: any) {
      console.error('[MSSQL DataSource] Load failed:', error.message);
      throw error;
    }
  }

  async close() {
    if (this.pool && !this.isClosed) {
      try {
        this.isClosed = true;
        await this.pool.close();
        this.pool = null;
        console.log('[MSSQL DataSource] Connection pool closed');
      } catch (error: any) {
        console.error('[MSSQL DataSource] Error closing pool:', error.message);
      }
    }
  }
}
