import { AppSupervisor } from '@nocobase/server';

export const redirect = async (ctx: any, next: () => Promise<void>) => {
  const {
    params: { state },
  } = ctx.action;

  const search = new URLSearchParams(decodeURIComponent(state));
  const authenticator = search.get('name');
  const appName = search.get('app');
  const redirectPath = search.get('redirect') || '/admin';

  let prefix = process.env.APP_PUBLIC_PATH || '';

  if (appName && appName !== 'main') {
    const appSupervisor = AppSupervisor.getInstance();
    if (appSupervisor?.runningMode !== 'single') {
      prefix += `apps/${appName}`;
    }
  }

  const auth = await ctx.app.authManager.get(authenticator, ctx);

  if (prefix.endsWith('/')) {
    prefix = prefix.slice(0, -1);
  }

  try {
    const { token } = await auth.signIn();
    ctx.redirect(`${prefix}${redirectPath}?authenticator=${authenticator}&token=${token}`);
  } catch (error: any) {
    ctx.logger.error('OIDC auth error', { error });
    ctx.redirect(
      `${prefix}/signin?redirect=${redirectPath}&authenticator=${authenticator}&error=${error?.message ?? 'error'}`,
    );
  }

  await next();
};

export default redirect;
