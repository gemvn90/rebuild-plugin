var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var postgres_datasource_exports = {};
__export(postgres_datasource_exports, {
  PostgresDataSource: () => PostgresDataSource
});
module.exports = __toCommonJS(postgres_datasource_exports);
var import_data_source_manager = require("@nocobase/data-source-manager");
var import_database = require("@nocobase/database");
class PostgresDataSource extends import_data_source_manager.DataSource {
  constructor(options) {
    super(options);
  }
  static async testConnection(options) {
    const testDb = new import_database.Database({
      dialect: "postgres",
      host: options.host,
      port: options.port,
      database: options.database,
      username: options.username,
      password: options.password,
      schema: options.schema || "public",
      logging: false,
      dialectOptions: options.ssl ? {
        ssl: typeof options.ssl === "object" ? options.ssl : { require: true, rejectUnauthorized: false }
      } : {}
    });
    try {
      await testDb.sequelize.authenticate();
      await testDb.close();
      return true;
    } catch (error) {
      await testDb.close();
      throw error;
    }
  }
  createCollectionManager(options) {
    this.database = new import_database.Database({
      dialect: "postgres",
      host: this.options.host,
      port: this.options.port,
      database: this.options.database,
      username: this.options.username,
      password: this.options.password,
      schema: this.options.schema || "public",
      logging: this.sqlLogger ? (sql) => this.sqlLogger.info(sql) : false,
      define: {
        charset: "utf8mb4"
      },
      pool: {
        max: 10,
        min: 2,
        acquire: 3e4,
        idle: 1e4
      },
      dialectOptions: this.options.ssl ? {
        ssl: typeof this.options.ssl === "object" ? this.options.ssl : {
          require: true,
          rejectUnauthorized: false
        }
      } : {},
      ...options
    });
    return new import_data_source_manager.SequelizeCollectionManager({
      database: this.database,
      collectionsFilter: (collection) => {
        return collection.options.introspected !== false;
      }
    });
  }
  async load() {
    this.logger.info(`Loading datasource: ${this.name}`);
    try {
      await this.database.sequelize.authenticate();
      this.logger.info(`Database connection established: ${this.name}`);
      if (this.options.autoDiscover !== false) {
        await this.discoverCollections();
      }
      this.logger.info(`Loaded successfully: ${this.name}`);
    } catch (error) {
      this.logger.error(`Failed to load: ${this.name}`, error);
      throw error;
    }
  }
  async discoverCollections() {
    this.logger.info(`Discovering collections...`);
    try {
      const queryInterface = this.database.sequelize.getQueryInterface();
      const schema = this.options.schema || "public";
      const tables = await queryInterface.showAllTables({ schema });
      this.logger.info(`Found ${tables.length} tables`);
      const total = tables.length;
      let loaded = 0;
      for (const tableName of tables) {
        try {
          await this.addCollection(tableName);
          loaded++;
          this.emitLoadingProgress({ total, loaded });
        } catch (error) {
          this.logger.warn(`Failed to add collection: ${tableName}`, error);
        }
      }
      this.logger.info(`Discovery completed`);
    } catch (error) {
      this.logger.error(`Discovery failed:`, error);
      throw error;
    }
  }
  async addCollection(tableName) {
    const fields = await this.inferFields(tableName);
    this.collectionManager.defineCollection({
      name: tableName,
      tableName,
      fields,
      introspected: true
      // Mark as introspected from database
    });
    this.logger.debug(`Added collection: ${tableName}`);
  }
  async inferFields(tableName) {
    const queryInterface = this.database.sequelize.getQueryInterface();
    const schema = this.options.schema || "public";
    const tableInfo = await queryInterface.describeTable(tableName, { schema });
    const fields = [];
    for (const [fieldName, attributes] of Object.entries(tableInfo)) {
      const field = this.mapPostgresTypeToNocoBase(fieldName, attributes);
      if (field) {
        fields.push(field);
      }
    }
    return fields;
  }
  mapPostgresTypeToNocoBase(fieldName, attributes) {
    var _a;
    const type = ((_a = attributes.type) == null ? void 0 : _a.toLowerCase()) || "";
    const field = {
      name: fieldName,
      primaryKey: attributes.primaryKey || false,
      allowNull: attributes.allowNull !== false,
      autoIncrement: attributes.autoIncrement || false,
      defaultValue: attributes.defaultValue
    };
    if (type.includes("bigint") || type.includes("bigserial")) {
      field.type = "bigInt";
    } else if (type.includes("integer") || type.includes("serial") || type.includes("smallint")) {
      field.type = "integer";
    } else if (type.includes("numeric") || type.includes("decimal") || type.includes("real") || type.includes("double")) {
      field.type = "float";
    } else if (type.includes("varchar") || type.includes("char") || type.includes("text")) {
      field.type = "string";
      if (attributes.length) {
        field.length = attributes.length;
      }
    } else if (type.includes("boolean") || type.includes("bool")) {
      field.type = "boolean";
    } else if (type.includes("timestamp") || type.includes("datetime")) {
      field.type = "date";
    } else if (type.includes("date") && !type.includes("time")) {
      field.type = "dateonly";
    } else if (type.includes("time") && !type.includes("stamp")) {
      field.type = "time";
    } else if (type.includes("json")) {
      field.type = "json";
    } else if (type.includes("uuid")) {
      field.type = "uuid";
    } else if (type.includes("array")) {
      field.type = "array";
    } else {
      field.type = "string";
    }
    return field;
  }
  async close() {
    this.logger.info(`Closing datasource: ${this.name}`);
    if (this.database) {
      await this.database.close();
    }
  }
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  PostgresDataSource
});
