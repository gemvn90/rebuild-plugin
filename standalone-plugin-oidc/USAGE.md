# Usage Guide for Standalone OIDC Plugin

## Installation in NocoBase

### Option 1: Install from package
```bash
cd your-nocobase-project
npm install /path/to/nocobase-plugin-oidc-1.8.28-standalone.tgz
```

### Option 2: Install from local directory
```bash
cd your-nocobase-project
npm install link:/path/to/standalone-plugin-oidc
```

## Configuration

After installation, you need to configure the OIDC plugin in your NocoBase application:

### 1. Enable the Plugin
Navigate to Admin Panel → Plugins and enable "Auth: OIDC"

### 2. Configure OIDC Provider
Go to Settings → Authentication → OIDC

#### Basic Configuration:
- **Issuer**: Your OIDC provider's issuer URL (e.g., `https://auth.example.com`)
- **Client ID**: The client ID from your OIDC provider
- **Client Secret**: The client secret from your OIDC provider
- **Scope**: Default is `openid profile email`

#### Field Mapping:
Map OIDC claims to NocoBase user fields:
- **Source**: OIDC claim name (e.g., `email`, `name`, `preferred_username`)
- **Target**: NocoBase field (email, username, phone, nickname)
- **User Bind Field**: Choose which field to bind users (email or username)

#### Advanced Configuration:
- **HTTP**: Check if NocoBase runs on HTTP (development)
- **Port**: Specify port if not 80/443
- **State Token**: Leave blank for automatic generation
- **Token Exchange**: Configure how to send client credentials
- **User Info Method**: GET or POST method for user info endpoint
- **Access Token Via**: Where to put access token (header, body, query)

### 3. Redirect URL Configuration
The plugin will generate a redirect URL for your OIDC provider. Copy this URL and configure it in your OIDC provider's allowed redirect URIs.

## Migration from Built-in Plugin

If you were using the built-in `plugin-oidc` from NocoBase:

1. **Backup Configuration**: Export your current OIDC settings
2. **Disable Built-in Plugin**: Disable `@nocobase/plugin-oidc` in the plugins list
3. **Install Standalone**: Install the standalone version
4. **Enable Standalone**: Enable the new OIDC plugin
5. **Restore Configuration**: Import your previous settings
6. **Test**: Verify OIDC authentication works correctly

## Troubleshooting

### Common Issues:

1. **Configuration Not Showing**: 
   - Ensure `@nocobase/plugin-auth` is installed and enabled
   - Check browser console for JavaScript errors

2. **OIDC Flow Failing**:
   - Verify issuer URL is accessible
   - Check client credentials are correct
   - Ensure redirect URL matches provider configuration

3. **User Creation Issues**:
   - Check field mappings match OIDC provider claims
   - Verify user bind field is correctly set
   - Enable "Sign up automatically" if needed

### Debug Mode:
Enable debug logging in NocoBase to see detailed OIDC flow information.

## Development

To modify or extend the standalone plugin:

```bash
# Clone the standalone project
git clone <repository-url>
cd standalone-plugin-oidc

# Install dependencies
npm install

# Start development build
npm run build:dev

# Test changes in NocoBase
npm pack
# Install the generated .tgz in your NocoBase project
```

## Support

For issues related to:
- **Plugin functionality**: Check this repository
- **NocoBase integration**: Refer to NocoBase documentation
- **OIDC provider setup**: Consult your OIDC provider's documentation
