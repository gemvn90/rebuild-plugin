import { BaseAuth } from '@nocobase/auth';
import { Issuer } from 'openid-client';
import { cookieName } from '../constants';

type ExchangeBodyItem = {
  enabled: boolean;
  paramName?: string;
  optionsKey: string;
};

type FieldMapItem = {
  source: string;
  target: string;
};

interface OIDCOptions {
  issuer?: string;
  clientId?: string;
  clientSecret?: string;
  idTokenSignedResponseAlg?: string;
  scope?: string;
  http?: boolean;
  port?: number;
  stateToken?: string;
  exchangeBodyKeys?: ExchangeBodyItem[];
  fieldMap?: FieldMapItem[];
  userBindField?: 'email' | 'username';
  userInfoMethod?: 'GET' | 'POST';
  accessTokenVia?: 'header' | 'body' | 'query';
}

export class OIDCAuth extends BaseAuth {
  constructor(config: any) {
    const { ctx } = config;
    super({
      ...config,
      userCollection: ctx.db.getCollection('users'),
    });
  }

  getRedirectUri(): string {
    const ctx = this.ctx;
    const { http, port } = this.getOptions();
    const protocol = http ? 'http' : 'https';
    const host = port ? `${ctx.hostname}${port ? `:${port}` : ''}` : ctx.host;
    const basePath = process.env.API_BASE_PATH || '';
    return `${protocol}://${host}${basePath}oidc:redirect`;
  }

  getOptions(): OIDCOptions {
    return (this.options?.oidc as OIDCOptions) || {};
  }

  private getExchangeBody(): Record<string, unknown> {
    const options = this.getOptions();
    const { exchangeBodyKeys } = options;

    if (!exchangeBodyKeys) {
      return {};
    }

    const body: Record<string, unknown> = {};
    exchangeBodyKeys
      .filter((item) => item.enabled)
      .forEach((item) => {
        const name = item.paramName || item.optionsKey;
        body[name] = (options as Record<string, unknown>)[item.optionsKey];
      });

    return body;
  }

  private mapField(userInfo: Record<string, any>) {
    const { fieldMap } = this.getOptions();

    if (!fieldMap) {
      return userInfo;
    }

    fieldMap.forEach((item) => {
      const { source, target } = item;
      if (userInfo[source]) {
        userInfo[target] = userInfo[source];
      }
    });

    return userInfo;
  }

  async createOIDCClient() {
    const { issuer, clientId, clientSecret, idTokenSignedResponseAlg } = this.getOptions();
    const discovered = await Issuer.discover(issuer!);
    return new discovered.Client({
      client_id: clientId!,
      client_secret: clientSecret,
      id_token_signed_response_alg: idTokenSignedResponseAlg || 'RS256',
    });
  }

  async validate() {
    const ctx = this.ctx;
    const { params: values } = ctx.action;
    const { userInfoMethod = 'GET', accessTokenVia = 'header', stateToken, userBindField = 'email' } =
      this.getOptions();

    const token = stateToken || ctx.cookies.get(cookieName);
    const search = new URLSearchParams(decodeURIComponent(values.state));

    if (search.get('token') !== token) {
      ctx.logger.error('nocobase_oidc state mismatch', { method: 'validate' });
      return null;
    }

    const client = await this.createOIDCClient();
    const tokens = await client.callback(
      this.getRedirectUri(),
      {
        code: values.code,
        iss: values.iss,
      },
      {},
      { exchangeBody: this.getExchangeBody() },
    );

    const userInfo = await client.userinfo(tokens, {
      method: userInfoMethod,
      via: accessTokenVia !== 'query' ? accessTokenVia : 'header',
      params: accessTokenVia === 'query' ? { access_token: (tokens as any).access_token } : {},
    });

    const mappedUserInfo = this.mapField(userInfo as Record<string, any>);
    const { nickname, username, name, sub, email, phone } = mappedUserInfo;
    const authenticator = this.authenticator;

    let user = await authenticator.findUser(sub);
    if (user) {
      return user;
    }

    if (userBindField === 'email' && email) {
      user = await this.userRepository.findOne({
        filter: { email },
      });
    } else if (userBindField === 'username' && username) {
      user = await this.userRepository.findOne({
        filter: { username },
      });
    }

    if (user) {
      await authenticator.addUser(user.id, {
        through: { uuid: sub },
      });
      return user;
    }

    const { autoSignup } = (this.options?.public as { autoSignup?: boolean } | undefined) || {};

    if (!autoSignup) {
      throw new Error('User not found');
    }

    if (username && !this.validateUsername(username)) {
      throw new Error('Username must be 2-16 characters in length (excluding @.<>"\'/)');
    }

    return authenticator.newUser(sub, {
      username: username ?? null,
      nickname: nickname || name || username || sub,
      email: email ?? null,
      phone: phone ?? null,
    });
  }
}

export default OIDCAuth;
