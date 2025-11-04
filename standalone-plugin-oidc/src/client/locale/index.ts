import { i18n } from '@nocobase/client';
import { useTranslation } from 'react-i18next';

export const NAMESPACE = 'oidc';

export function useOidcTranslation() {
  return useTranslation([NAMESPACE, 'client'], { nsMode: 'fallback' });
}

export function lang(key: string) {
  return i18n.t(key, { ns: [NAMESPACE, 'client'], nsMode: 'fallback' });
}
