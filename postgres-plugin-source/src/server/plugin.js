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
var plugin_exports = {};
__export(plugin_exports, {
  PluginDataSourcePostgresServer: () => PluginDataSourcePostgresServer,
  default: () => plugin_default
});
module.exports = __toCommonJS(plugin_exports);
var import_server = require("@nocobase/server");
var import_database = require("@nocobase/database");
var import_postgres_datasource = require("./postgres-datasource");
var import_constants = require("../constants");
class PluginDataSourcePostgresServer extends import_server.Plugin {
  async beforeLoad() {
    this.app.log.info("[PostgreSQL DataSource Plugin] Before load");
  }
  async load() {
    this.app.log.info("[PostgreSQL DataSource Plugin] Loading...");
    const dataSourceManager = this.app.dataSourceManager;
    if (!dataSourceManager) {
      this.app.log.error("[PostgreSQL DataSource Plugin] Data Source Manager not found");
      return;
    }
    dataSourceManager.factory.register(import_constants.DATA_SOURCE_TYPE, import_postgres_datasource.PostgresDataSource);
    this.app.log.info(`[PostgreSQL DataSource Plugin] Registered datasource type: ${import_constants.DATA_SOURCE_TYPE}`);
    this.app.resourcer.define({
      name: "postgresConnections",
      actions: {
        test: async (ctx, next) => {
          var _a;
          const { host, port, database, username, password, schema, ssl } = ctx.action.params.values || {};
          if (!host || !port || !database || !username || !password) {
            ctx.body = {
              success: false,
              error: "Missing required connection parameters"
            };
            return next();
          }
          try {
            await import_postgres_datasource.PostgresDataSource.testConnection({
              name: "test",
              host,
              port: parseInt(port),
              database,
              username,
              password,
              schema: schema || "public",
              ssl
            });
            const testDb = new import_database.Database({
              dialect: "postgres",
              host,
              port: parseInt(port),
              database,
              username,
              password,
              schema: schema || "public",
              logging: false
            });
            const [results] = await testDb.sequelize.query("SELECT version()");
            const version = ((_a = results == null ? void 0 : results[0]) == null ? void 0 : _a.version) || "Unknown";
            await testDb.close();
            ctx.body = {
              success: true,
              message: "Connection successful",
              info: {
                version
              }
            };
          } catch (error) {
            ctx.body = {
              success: false,
              error: error.message || error.toString()
            };
          }
          await next();
        }
      }
    });
    this.app.acl.registerSnippet({
      name: "pm.data-source-postgres",
      actions: ["postgresConnections:*", "dataSources:create:postgres-external"]
    });
    this.app.log.info("[PostgreSQL DataSource Plugin] Loaded successfully");
  }
  async install() {
    this.app.log.info("[PostgreSQL DataSource Plugin] Installing...");
  }
  async afterEnable() {
    this.app.log.info("[PostgreSQL DataSource Plugin] Enabled");
  }
  async afterDisable() {
    this.app.log.info("[PostgreSQL DataSource Plugin] Disabled");
  }
  async remove() {
    this.app.log.info("[PostgreSQL DataSource Plugin] Removing...");
  }
}
var plugin_default = PluginDataSourcePostgresServer;
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  PluginDataSourcePostgresServer
});
