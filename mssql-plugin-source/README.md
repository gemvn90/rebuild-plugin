# MSSQL External Data Source Plugin

This plugin allows you to connect external Microsoft SQL Server (MSSQL) databases as data sources in NocoBase.

## Features

- Connect to external MSSQL/SQL Server databases
- Support for SQL Server Authentication and Windows Authentication
- Test connection before saving
- Support for TLS encryption
- Named instances support
- Auto-discover tables from the database
- Configurable timeouts

## Installation

1. Upload the plugin package via NocoBase Plugin Manager
2. Enable the plugin
3. Go to Data Source Manager to add a MSSQL connection

## Configuration Options

### Connection Settings

- **Display Name**: The connection name to display in NocoBase
- **Host**: MSSQL server hostname or IP address
- **Port**: MSSQL server port number (default: 1433)
- **Database**: Name of the MSSQL database
- **Instance**: MSSQL instance name (optional, for named instances)
- **Use Windows Authentication**: Enable Windows/NTLM authentication
- **Username**: Database username (for SQL Server Authentication)
- **Password**: Database password
- **Domain**: Windows domain (required for Windows Authentication)

### Advanced Settings

- **Encrypt Connection**: Enable TLS encryption (recommended)
- **Trust Server Certificate**: Trust server certificate (use with caution in production)
- **Connection Timeout**: Connection timeout in milliseconds (default: 15000)
- **Request Timeout**: Request timeout in milliseconds (default: 15000)
- **Auto Discover Tables**: Automatically discover tables from the database

## Requirements

- Microsoft SQL Server 2012 or later
- Network access to MSSQL server
- Valid database credentials

## Authentication Methods

### SQL Server Authentication

1. Uncheck "Use Windows Authentication"
2. Enter username and password
3. Test connection

### Windows Authentication

1. Check "Use Windows Authentication"
2. Enter domain name
3. Optionally enter username and password for domain authentication
4. Test connection

## Version

v1.0.0 - Initial release with full MSSQL support

## Technical Details

- Built with NocoBase Data Source Manager architecture
- Uses `mssql` npm package for connections
- Supports all major MSSQL features and authentication methods
- Properly structured with `options` object nesting for compatibility
