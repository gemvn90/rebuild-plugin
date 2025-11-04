declare var process: any;
declare var __dirname: string;

declare module '@nocobase/client' {
  export class Plugin {
    app: any;
    pm: any;
  }
  export const css: any;
  export const i18n: any;
  export function useAPIClient(): any;
  export function useApp(): any;
  export const SchemaComponent: any;
}

declare module '@nocobase/plugin-auth/client' {
  const AuthPlugin: any;
  export default AuthPlugin;
  export type Authenticator = any;
}

declare module '@nocobase/auth' {
  export class BaseAuth {
    app: any;
    ctx: any;
    options: any;
    authenticator: any;
    userRepository: any;
    constructor(options: any);
    signIn(...args: any[]): Promise<any>;
    getUserRepository(): any;
    getOptions(): any;
    validateUsername(username: string): boolean;
  }
}

declare module '@nocobase/server' {
  export class Plugin {
    app: any;
    db: any;
  }
  export class Gateway {
    static getInstance(): Gateway;
    addAppSelectorMiddleware(middleware: any): void;
  }
  export class AppSupervisor {
    static getInstance(): AppSupervisor;
    runningMode?: string;
  }
  export class Migration {
    app: any;
    db: any;
  }
  export type InstallOptions = any;
}

declare module 'react-router-dom';
