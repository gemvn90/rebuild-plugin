import { Plugin } from '@nocobase/client';
import { authType } from '../constants';
import OIDCButton from './OIDCButton';
import { Options } from './Options';

class PluginOIDCClient extends Plugin {
  name = 'oidc';
  async load() {
    const auth = this.app.pm.get('@nocobase/plugin-auth');
    if (!auth) {
      console.error('Plugin @nocobase/plugin-auth is not loaded.');
      return;
    }
    auth.registerType(authType, {
      components: {
        SignInButton: OIDCButton,
        AdminSettingsForm: Options,
      },
    });
  }
}

export default PluginOIDCClient;
export { PluginOIDCClient };
