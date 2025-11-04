// @ts-nocheck
import { FormTab } from '@formily/antd-v5';
import { SchemaComponent } from '@nocobase/client';
import React from 'react';
import { DEFAULT_PORT, DEFAULT_DATABASE } from '../constants';

export const ConfigurationForm: React.FC = () => {
  const schema = {
    type: 'object',
    properties: {
      displayName: {
        type: 'string',
        title: '{{t("Display Name")}}',
        'x-decorator': 'FormItem',
        'x-component': 'Input',
        'x-decorator-props': {
          tooltip: '{{t("The connection name to display in NocoBase")}}',
        },
        required: true,
      },
      options: {
        type: 'object',
        properties: {
          tabs: {
            type: 'void',
            'x-component': 'FormTab',
            'x-component-props': {},
            properties: {
              connection: {
                type: 'void',
                'x-component': 'FormTab.TabPane',
                'x-component-props': {
                  tab: '{{t("Connection Settings")}}',
                },
                properties: {
                  host: {
                    type: 'string',
                    title: '{{t("Host")}}',
                    'x-decorator': 'FormItem',
                    'x-component': 'Input',
                    'x-decorator-props': {
                      tooltip: '{{t("MSSQL server hostname or IP address")}}',
                    },
                    default: 'localhost',
                    required: true,
                  },
                  port: {
                    type: 'number',
                    title: '{{t("Port")}}',
                    'x-decorator': 'FormItem',
                    'x-component': 'InputNumber',
                    'x-decorator-props': {
                      tooltip: '{{t("MSSQL server port number")}}',
                    },
                    'x-component-props': {
                      min: 1,
                      max: 65535,
                      style: { width: '100%' },
                    },
                    default: DEFAULT_PORT,
                    required: true,
                  },
                  database: {
                    type: 'string',
                    title: '{{t("Database")}}',
                    'x-decorator': 'FormItem',
                    'x-component': 'Input',
                    'x-decorator-props': {
                      tooltip: '{{t("Name of the MSSQL database")}}',
                    },
                    default: DEFAULT_DATABASE,
                    required: true,
                  },
                  instance: {
                    type: 'string',
                    title: '{{t("Instance")}}',
                    'x-decorator': 'FormItem',
                    'x-component': 'Input',
                    'x-decorator-props': {
                      tooltip: '{{t("MSSQL instance name (optional)")}}',
                    },
                  },
                  useWindowsAuth: {
                    type: 'boolean',
                    title: '{{t("Use Windows Authentication")}}',
                    'x-decorator': 'FormItem',
                    'x-component': 'Checkbox',
                    'x-decorator-props': {
                      tooltip: '{{t("Use Windows Authentication instead of SQL Server Authentication")}}',
                    },
                    default: false,
                  },
                  username: {
                    type: 'string',
                    title: '{{t("Username")}}',
                    'x-decorator': 'FormItem',
                    'x-component': 'Input',
                    'x-decorator-props': {
                      tooltip: '{{t("Database username for authentication")}}',
                    },
                    'x-reactions': {
                      dependencies: ['options.useWindowsAuth'],
                      fulfill: {
                        state: {
                          visible: '{{!$deps[0]}}',
                          required: '{{!$deps[0]}}',
                        },
                      },
                    },
                  },
                  password: {
                    type: 'string',
                    title: '{{t("Password")}}',
                    'x-decorator': 'FormItem',
                    'x-component': 'Password',
                    'x-decorator-props': {
                      tooltip: '{{t("Database password for authentication")}}',
                    },
                    'x-reactions': {
                      dependencies: ['options.useWindowsAuth'],
                      fulfill: {
                        state: {
                          visible: '{{!$deps[0]}}',
                          required: '{{!$deps[0]}}',
                        },
                      },
                    },
                  },
                  domain: {
                    type: 'string',
                    title: '{{t("Domain")}}',
                    'x-decorator': 'FormItem',
                    'x-component': 'Input',
                    'x-decorator-props': {
                      tooltip: '{{t("Windows domain (required for Windows Auth)")}}',
                    },
                    'x-reactions': {
                      dependencies: ['options.useWindowsAuth'],
                      fulfill: {
                        state: {
                          visible: '{{$deps[0]}}',
                          required: '{{$deps[0]}}',
                        },
                      },
                    },
                  },
                },
              },
              advanced: {
                type: 'void',
                'x-component': 'FormTab.TabPane',
                'x-component-props': {
                  tab: '{{t("Advanced Settings")}}',
                },
                properties: {
                  encrypt: {
                    type: 'boolean',
                    title: '{{t("Encrypt Connection")}}',
                    'x-decorator': 'FormItem',
                    'x-component': 'Checkbox',
                    'x-decorator-props': {
                      tooltip: '{{t("Enable TLS encryption")}}',
                    },
                    default: true,
                  },
                  trustServerCertificate: {
                    type: 'boolean',
                    title: '{{t("Trust Server Certificate")}}',
                    'x-decorator': 'FormItem',
                    'x-component': 'Checkbox',
                    'x-decorator-props': {
                      tooltip: '{{t("Trust server certificate (use with caution)")}}',
                    },
                    default: false,
                  },
                  connectionTimeout: {
                    type: 'number',
                    title: '{{t("Connection Timeout")}}',
                    'x-decorator': 'FormItem',
                    'x-component': 'InputNumber',
                    'x-decorator-props': {
                      tooltip: '{{t("Connection timeout in milliseconds")}}',
                    },
                    'x-component-props': {
                      min: 1000,
                      max: 60000,
                      step: 1000,
                      style: { width: '100%' },
                    },
                    default: 15000,
                  },
                  requestTimeout: {
                    type: 'number',
                    title: '{{t("Request Timeout")}}',
                    'x-decorator': 'FormItem',
                    'x-component': 'InputNumber',
                    'x-decorator-props': {
                      tooltip: '{{t("Request timeout in milliseconds")}}',
                    },
                    'x-component-props': {
                      min: 1000,
                      max: 60000,
                      step: 1000,
                      style: { width: '100%' },
                    },
                    default: 15000,
                  },
                  autoDiscover: {
                    type: 'boolean',
                    title: '{{t("Auto Discover Tables")}}',
                    'x-decorator': 'FormItem',
                    'x-component': 'Checkbox',
                    'x-decorator-props': {
                      tooltip: '{{t("Automatically discover tables from the database")}}',
                    },
                    default: true,
                  },
                },
              },
            },
          },
        },
      },
    },
  };

  return (
    <SchemaComponent
      schema={schema}
      components={{ FormTab }}
    />
  );
};
