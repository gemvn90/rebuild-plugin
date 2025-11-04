import { LoginOutlined } from '@ant-design/icons';
import { css, useAPIClient } from '@nocobase/client';
import type { Authenticator } from '@nocobase/plugin-auth/client';
import { Button, Space, message } from 'antd';
import React, { useCallback, useEffect, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { useOidcTranslation } from './locale';

const wrapperClass = css`
  display: flex;
`;

interface OIDCButtonProps {
  authenticator: Authenticator;
}

export const OIDCButton: React.FC<OIDCButtonProps> = ({ authenticator }) => {
  const { t } = useOidcTranslation();
  const api = useAPIClient();
  const location = useLocation();
  const search = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const redirect = search.get('redirect');

  const handleSignIn = useCallback(async () => {
    const response = await api.request({
      method: 'post',
      url: 'oidc:getAuthUrl',
      headers: {
        'X-Authenticator': authenticator.name,
      },
      data: {
        redirect,
      },
    });

    const authUrl = response?.data?.data ?? response?.data;
    if (authUrl) {
      window.location.replace(authUrl);
    }
  }, [api, authenticator.name, redirect]);

  useEffect(() => {
    const current = search.get('authenticator');
    const error = search.get('error');

    if (current === authenticator.name && error) {
      message.error(t(error));
    }
  }, [authenticator.name, search, t]);

  return (
    <Space direction="vertical" className={wrapperClass}>
      <Button shape="round" block icon={<LoginOutlined />} onClick={handleSignIn}>
        {t(authenticator.title ?? authenticator.name, {
          defaultValue: authenticator.title ?? authenticator.name,
        })}
      </Button>
    </Space>
  );
};

export default OIDCButton;
