// @ts-nocheck
import React, { useMemo, useState } from 'react';
import { useForm, useField } from '@formily/react';
import { cloneDeep, uniqueId } from 'lodash';
import { 
  useAPIClient, 
  useActionContext, 
  useDataSourceManager,
  useRecord,
  useCompile,
  useCollectionManager_deprecated,
  useCancelAction,
  SchemaComponent,
  ActionContextProvider,
  RecordProvider,
  useRequest,
} from '@nocobase/client';
import { useParams } from 'react-router-dom';
import { Button, Dropdown } from 'antd';
import { PlusOutlined, DownOutlined } from '@ant-design/icons';

/**
 * Get schema for collection creation form
 */
const getSchema = (schema, category, compile) => {
  if (!schema) {
    return;
  }

  const properties = cloneDeep(schema.configurableProperties) as any;

  if (schema.hasDefaultValue === true) {
    properties['defaultValue'] = cloneDeep(schema.default.uiSchema);
    properties['defaultValue']['title'] = compile('{{ t("Default value") }}');
    properties['defaultValue']['x-decorator'] = 'FormItem';
  }
  
  const initialValue: any = {
    name: `t_${uniqueId()}`,
    template: schema.name,
    view: schema.name === 'view',
    category,
    ...cloneDeep(schema.default),
  };
  
  if (initialValue.reverseField) {
    initialValue.reverseField.name = `f_${uniqueId()}`;
  }
  
  return {
    type: 'object',
    properties: {
      [uniqueId()]: {
        type: 'void',
        'x-component': 'Action.Drawer',
        'x-component-props': {
          getContainer: '{{ getContainer }}',
        },
        'x-decorator': 'Form',
        'x-decorator-props': {
          useValues(options) {
            return useRequest(
              () =>
                Promise.resolve({
                  data: initialValue,
                }),
              options,
            );
          },
        },
        title: '{{ t("Create collection") }}',
        properties: {
          summary: {
            type: 'void',
            'x-component': 'TemplateSummay',
            'x-component-props': {
              schemaKey: schema.name,
            },
          },
          ...properties,
          footer: {
            type: 'void',
            'x-component': 'Action.Drawer.Footer',
            properties: {
              action1: {
                title: '{{ t("Cancel") }}',
                'x-component': 'Action',
                'x-component-props': {
                  useAction: '{{ useCancelAction }}',
                },
              },
              action2: {
                title: '{{ t("Submit") }}',
                'x-component': 'Action',
                'x-component-props': {
                  type: 'primary',
                  useAction: '{{ useCreatePostgresCollection }}',
                },
              },
            },
          },
        },
      },
    },
  };
};

/**
 * Custom hook for creating collections in PostgreSQL datasources
 */
const useCreatePostgresCollection = () => {
  const form = useForm();
  const { refreshCM } = useCollectionManager_deprecated();
  const ctx = useActionContext();
  const { name: dataSourceKey } = useParams();
  const api = useAPIClient();
  const dm = useDataSourceManager();
  const field = useField();
  
  return {
    async run() {
      console.log('[PostgreSQL Client] useCreatePostgresCollection called');
      console.log('[PostgreSQL Client] DataSource key:', dataSourceKey);
      
      field.data = field.data || {};
      field.data.loading = true;
      
      try {
        await form.submit();
        const values = cloneDeep(form.values);
        
        console.log('[PostgreSQL Client] Form values:', values);
        
        if (!values.autoCreateReverseField) {
          delete values.reverseField;
        }
        delete values.autoCreateReverseField;
        
        // Direct API call
        console.log('[PostgreSQL Client] Sending request to:', `dataSources/${dataSourceKey}/collections:create`);
        
        await api.request({
          url: `dataSources/${dataSourceKey}/collections:create`,
          method: 'post',
          data: {
            logging: true,
            ...values,
          },
        });
        
        console.log('[PostgreSQL Client] Collection created successfully');
        
        ctx.setVisible(false);
        await form.reset();
        field.data.loading = false;
        
        // Refresh datasource
        const dataSource = dm.getDataSource(dataSourceKey);
        if (dataSource) {
          await dataSource.reload();
        }
        
        await refreshCM();
        
        // Reload page to show new collection
        window.location.reload();
        
      } catch (error) {
        console.error('[PostgreSQL Client] Error creating collection:', error);
        field.data.loading = false;
      }
    },
  };
};

/**
 * Custom AddCollection component for PostgreSQL datasources
 * Complete override of the default AddCollection to use direct API calls
 */
export const PostgresAddCollectionAction = (props) => {
  const { scope, getContainer, item: record, children, trigger, align } = props;
  const { getTemplate } = useCollectionManager_deprecated();
  const [visible, setVisible] = useState(false);
  const [schema, setSchema] = useState({});
  const compile = useCompile();
  const { name: dataSourceKey } = useParams();
  
  console.log('[PostgreSQL Client] ==========================================');
  console.log('[PostgreSQL Client] PostgresAddCollectionAction RENDERED');
  console.log('[PostgreSQL Client] Props:', props);
  console.log('[PostgreSQL Client] Record:', record);
  console.log('[PostgreSQL Client] DataSource Key from params:', dataSourceKey);
  
  // Debug templates
  const allTemplates = useMemo(() => {
    console.log('[PostgreSQL Client] Getting templates...');
    
    // getTemplate() returns a single template or array of templates
    // We need to get ALL templates and filter by dataSourceType
    let templates = [];
    
    try {
      // Try with dataSourceType
      const templatesWithType = getTemplate('postgres-external');
      console.log('[PostgreSQL Client] Templates (postgres-external):', templatesWithType);
      
      if (templatesWithType) {
        // If it's a single template, wrap in array
        if (Array.isArray(templatesWithType)) {
          templates = templatesWithType;
        } else {
          templates = [templatesWithType];
        }
      }
      
      // If no postgres-specific templates, try getting default templates
      if (templates.length === 0) {
        const defaultTemplates = getTemplate();
        console.log('[PostgreSQL Client] Default templates:', defaultTemplates);
        console.log('[PostgreSQL Client] Default template availableFieldInterfaces:', 
          defaultTemplates?.availableFieldInterfaces);
        console.log('[PostgreSQL Client] Template prototype availableFieldInterfaces:',
          Object.getPrototypeOf(defaultTemplates)?.availableFieldInterfaces);
        console.log('[PostgreSQL Client] Template has own property availableFieldInterfaces:',
          defaultTemplates?.hasOwnProperty('availableFieldInterfaces'));
        console.log('[PostgreSQL Client] Property descriptor:',
          Object.getOwnPropertyDescriptor(defaultTemplates, 'availableFieldInterfaces'));
        console.log('[PostgreSQL Client] All own properties:',
          Object.keys(defaultTemplates));
        console.log('[PostgreSQL Client] Template constructor name:',
          defaultTemplates?.constructor?.name);
        
        if (defaultTemplates) {
          // If it's a single template, wrap in array
          if (Array.isArray(defaultTemplates)) {
            templates = defaultTemplates;
          } else {
            templates = [defaultTemplates];
          }
        }
      }
    } catch (error) {
      console.error('[PostgreSQL Client] Error getting templates:', error);
    }
    
    console.log('[PostgreSQL Client] Final templates array:', templates);
    console.log('[PostgreSQL Client] Templates count:', templates.length);
    
    return templates;
  }, [getTemplate]);
  
  const items = useMemo(() => {
    if (!allTemplates || allTemplates.length === 0) {
      console.log('[PostgreSQL Client] NO TEMPLATES FOUND!');
      return [];
    }
    
    const menuItems = allTemplates.map((template) => {
      console.log('[PostgreSQL Client] Template:', template.name, template.title);
      return {
        label: compile(template.title),
        key: template.name,
      };
    });
    
    console.log('[PostgreSQL Client] Menu items:', menuItems);
    return menuItems;
  }, [allTemplates, compile]);

  console.log('[PostgreSQL Client] Rendering component with', items?.length, 'menu items');
  console.log('[PostgreSQL Client] Visible state:', visible);
  
  return (
    <RecordProvider record={record}>
      <ActionContextProvider value={{ visible, setVisible }}>
        <Dropdown
          trigger={trigger}
          menu={{
            onClick: (info) => {
              console.log('[PostgreSQL Client] Menu item clicked:', info.key);
              
              // Get the selected template
              const selectedTemplate = allTemplates.find(t => t.name === info.key);
              console.log('[PostgreSQL Client] Selected template:', selectedTemplate);
              console.log('[PostgreSQL Client] Template availableFieldInterfaces:', 
                selectedTemplate?.availableFieldInterfaces);
              console.log('[PostgreSQL Client] Template supportDataSourceType:', 
                selectedTemplate?.supportDataSourceType);
              
              const schema = getSchema(
                selectedTemplate,
                record?.key || record?.name,
                compile,
              );
              
              console.log('[PostgreSQL Client] Generated schema:', schema);
              
              setSchema(schema);
              setVisible(true);
              
              console.log('[PostgreSQL Client] Dialog should open now');
            },
            items,
          }}
        >
          {children || (
            <Button 
              icon={<PlusOutlined />} 
              type={props.type}
              onClick={() => {
                console.log('[PostgreSQL Client] Create Collection button clicked');
              }}
            >
              {compile('{{ t("Create collection") }}')} <DownOutlined />
            </Button>
          )}
        </Dropdown>
        <SchemaComponent
          schema={schema}
          components={{}}
          scope={{
            getContainer,
            useCancelAction,
            useCreatePostgresCollection,
            ...scope,
          }}
        />
      </ActionContextProvider>
    </RecordProvider>
  );
};

export const PostgresAddCollection = (props) => {
  const record = useRecord();
  console.log('[PostgreSQL Client] PostgresAddCollection wrapper');
  return <PostgresAddCollectionAction item={record} {...props} />;
};
