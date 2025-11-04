import { InstallOptions, Plugin, Gateway } from '@nocobase/server';
import { resolve } from 'path';
import { authType } from '../constants';
import { OIDCAuth } from './oidc-auth';
import { getAuthUrl } from './actions/getAuthUrl';
import { redirect } from './actions/redirect';

export class PluginOIDCServer extends Plugin {
  afterAdd() {}

  beforeLoad() {}

  async load() {
    this.db.addMigrations({
      namespace: 'auth',
      directory: resolve(__dirname, 'migrations'),
      context: {
        plugin: this,
      },
    });

    this.app.authManager.registerTypes(authType, {
      auth: OIDCAuth,
    });

    this.app.resource({
      name: 'oidc',
      actions: {
        getAuthUrl,
        redirect,
      },
    });

    this.app.acl.allow('oidc', '*', 'public');

    Gateway.getInstance().addAppSelectorMiddleware(async (ctx: any, next: () => Promise<void>) => {
      const { req } = ctx;
      const url = new URL(req.url, `http://${req.headers.host}`);
      const state = url.searchParams.get('state');

      if (state) {
        const search = new URLSearchParams(state);
        const appName = search.get('app');
        if (appName) {
          ctx.resolvedAppName = appName;
        }
      }

      await next();
    });
  }

  async install(_options?: InstallOptions) {}

  async afterEnable() {}

  async afterDisable() {}

  async remove() {}
}

export default PluginOIDCServer;
