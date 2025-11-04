// @ts-nocheck
import { CollectionTemplate } from '@nocobase/client';

export class PostgresGeneralCollectionTemplate extends CollectionTemplate {
  constructor(collectionTemplateManager) {
    super(collectionTemplateManager);
    
    // CRITICAL: Set all properties in constructor to ensure they're available
    this.name = 'general';
    this.title = '{{t("General collection")}}';
    this.order = 1;
    this.color = 'blue';
    
    this.supportDataSourceType = ['postgres-external'];
    
    // IMPORTANT: Recreate object every time to avoid reference issues
    this.availableFieldInterfaces = {
      include: [
        // Basic types
        'input', 'textarea', 'number', 'integer', 'percent', 'checkbox',
        'select', 'multipleSelect', 'radioGroup', 'checkboxGroup',
        // Date & Time
        'datetime', 'date', 'time',
        // Advanced
        'email', 'phone', 'url', 'color', 'icon', 'password',
        'json', 'richText', 'markdown',
        // Relations
        'linkTo', 'm2o', 'o2m', 'm2m', 'o2o', 'oho', 'obo',
        // System
        'id', 'createdAt', 'updatedAt', 'createdBy', 'updatedBy'
      ]
    };
    
    this.default = {
      fields: [],
      autoGenId: true,
      createdBy: true,
      updatedBy: true,
      createdAt: true,
      updatedAt: true,
      sortable: false,
      logging: false,
    };
    
    this.configurableProperties = {
      title: {
        type: 'string',
        title: '{{t("Collection display name")}}',
        required: true,
        'x-decorator': 'FormItem',
        'x-component': 'Input',
      },
      name: {
        type: 'string',
        title: '{{t("Collection name")}}',
        required: true,
        'x-decorator': 'FormItem',
        'x-component': 'Input',
        'x-validator': [
          {
            pattern: /^[a-zA-Z][a-zA-Z0-9_]*$/,
            message: '{{t("Must start with a letter and can only contain letters, numbers, and underscores")}}',
          },
        ],
        description: '{{t("Randomly generated and can be modified. Support letters, numbers and underscores, must start with a letter.")}}',
      },
      description: {
        type: 'string',
        title: '{{t("Description")}}',
        'x-decorator': 'FormItem',
        'x-component': 'Input.TextArea',
      },
    };
    
    // DEBUG: Log to verify properties are set
    console.log('[PostgreSQL Template] Constructor called, properties:', {
      name: this.name,
      hasAvailableFieldInterfaces: !!this.availableFieldInterfaces,
      includeCount: this.availableFieldInterfaces?.include?.length,
      hasSupportDataSourceType: !!this.supportDataSourceType
    });
  }
}

// CRITICAL: Set properties on prototype to ensure they survive cloning
PostgresGeneralCollectionTemplate.prototype.name = 'general';
PostgresGeneralCollectionTemplate.prototype.title = '{{t("General collection")}}';
PostgresGeneralCollectionTemplate.prototype.order = 1;
PostgresGeneralCollectionTemplate.prototype.color = 'blue';
PostgresGeneralCollectionTemplate.prototype.supportDataSourceType = ['postgres-external'];
PostgresGeneralCollectionTemplate.prototype.availableFieldInterfaces = {
  include: [
    // Basic types
    'input', 'textarea', 'number', 'integer', 'percent', 'checkbox',
    'select', 'multipleSelect', 'radioGroup', 'checkboxGroup',
    // Date & Time
    'datetime', 'date', 'time',
    // Advanced
    'email', 'phone', 'url', 'color', 'icon', 'password',
    'json', 'richText', 'markdown',
    // Relations
    'linkTo', 'm2o', 'o2m', 'm2m', 'o2o', 'oho', 'obo',
    // System
    'id', 'createdAt', 'updatedAt', 'createdBy', 'updatedBy'
  ]
};
PostgresGeneralCollectionTemplate.prototype.default = {
  fields: [],
  autoGenId: true,
  createdBy: true,
  updatedBy: true,
  createdAt: true,
  updatedAt: true,
  sortable: false,
  logging: false,
};
PostgresGeneralCollectionTemplate.prototype.configurableProperties = {
  title: {
    type: 'string',
    title: '{{t("Collection display name")}}',
    required: true,
    'x-decorator': 'FormItem',
    'x-component': 'Input',
  },
  name: {
    type: 'string',
    title: '{{t("Collection name")}}',
    required: true,
    'x-decorator': 'FormItem',
    'x-component': 'Input',
    'x-validator': [
      {
        pattern: /^[a-zA-Z][a-zA-Z0-9_]*$/,
        message: '{{t("Must start with a letter and can only contain letters, numbers, and underscores")}}',
      },
    ],
    description: '{{t("Randomly generated and can be modified. Support letters, numbers and underscores, must start with a letter.")}}',
  },
  description: {
    type: 'string',
    title: '{{t("Description")}}',
    'x-decorator': 'FormItem',
    'x-component': 'Input.TextArea',
  },
};
