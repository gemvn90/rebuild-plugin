// @ts-nocheck
import { FormTab } from '@formily/antd-v5';
import { SchemaComponent } from '@nocobase/client';
import React from 'react';
import { DEFAULT_PORT, DEFAULT_SCHEMA } from '../constants';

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
                      tooltip: '{{t("PostgreSQL server hostname or IP address")}}',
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
                      tooltip: '{{t("PostgreSQL server port number")}}',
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
                      tooltip: '{{t("Name of the PostgreSQL database")}}',
                    },
                    required: true,
                  },
                  username: {
                    type: 'string',
                    title: '{{t("Username")}}',
                    'x-decorator': 'FormItem',
                    'x-component': 'Input',
                    'x-decorator-props': {
                      tooltip: '{{t("Database username for authentication")}}',
                    },
                    required: true,
                  },
                  password: {
                    type: 'string',
                    title: '{{t("Password")}}',
                    'x-decorator': 'FormItem',
                    'x-component': 'Password',
                    'x-decorator-props': {
                      tooltip: '{{t("Database password for authentication")}}',
                    },
                    required: true,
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
                  schema: {
                    type: 'string',
                    title: '{{t("Schema")}}',
                    'x-decorator': 'FormItem',
                    'x-component': 'Input',
                    'x-decorator-props': {
                      tooltip: '{{t("PostgreSQL schema name, defaults to public")}}',
                    },
                    default: DEFAULT_SCHEMA,
                  },
                  ssl: {
                    type: 'boolean',
                    title: '{{t("Use SSL")}}',
                    'x-decorator': 'FormItem',
                    'x-component': 'Checkbox',
                    'x-decorator-props': {
                      tooltip: '{{t("Enable SSL/TLS connection")}}',
                    },
                    default: false,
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
