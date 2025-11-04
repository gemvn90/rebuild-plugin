const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const esbuild = require('esbuild');

console.log('📦 Bundling dependencies...');

const distDir = path.join(__dirname, '..', 'dist');
const distNodeModules = path.join(distDir, 'node_modules');

// Dependencies to bundle with their sub-dependencies
const depsToBundle = [
  'nanoid',
  'openid-client',
  // openid-client dependencies:
  'jose',
  'lru-cache',
  'object-hash',
  'oidc-token-hash',
  // lru-cache dependencies:
  'yallist'
];

// Create dist/node_modules directory
if (!fs.existsSync(distNodeModules)) {
  fs.mkdirSync(distNodeModules, { recursive: true });
}

// Copy each dependency
depsToBundle.forEach(dep => {
  console.log(`  Copying ${dep}...`);
  
  const sourceDir = path.join(__dirname, '..', 'node_modules', dep);
  const targetDir = path.join(distNodeModules, dep);
  
  if (!fs.existsSync(sourceDir)) {
    console.warn(`  ⚠ Warning: ${dep} not found in node_modules. Installing...`);
    // Try to install it
    try {
      execSync(`npm install ${dep} --no-save --legacy-peer-deps`, {
        cwd: path.join(__dirname, '..'),
        stdio: 'inherit'
      });
    } catch (e) {
      console.error(`  ❌ Error: Failed to install ${dep}`);
      process.exit(1);
    }
  }
  
  // Copy directory recursively
  copyRecursiveSync(sourceDir, targetDir);
  console.log(`  ✓ Copied ${dep}`);
});

console.log('✅ Dependencies bundled successfully!');

// Bundle client code with esbuild
console.log('\n📦 Bundling client code...');
const clientIndexPath = path.join(distDir, 'client', 'index.js');

if (fs.existsSync(clientIndexPath)) {
  // Backup the original
  const originalContent = fs.readFileSync(clientIndexPath, 'utf8');
  const backupPath = path.join(distDir, 'client', 'index.original.js');
  fs.writeFileSync(backupPath, originalContent);
  
  try {
    // Bundle with esbuild
    esbuild.buildSync({
      entryPoints: [backupPath],
      bundle: true,
      outfile: clientIndexPath,
      format: 'cjs',
      platform: 'browser',
      minify: true,
      external: [
        '@nocobase/client',
        '@nocobase/plugin-auth/client',
        'react',
        'react-dom',
        'react-i18next',
        'antd',
        '@ant-design/icons',
        '@formily/antd-v5',
        '@formily/react',
        'react-router-dom',
        'react/jsx-runtime'
      ]
    });
    
    // Remove backup
    fs.unlinkSync(backupPath);
    console.log('  ✓ Client code bundled');
  } catch (error) {
    console.error('  ❌ Error bundling client:', error.message);
    // Restore original if bundling fails
    if (fs.existsSync(backupPath)) {
      fs.copyFileSync(backupPath, clientIndexPath);
      fs.unlinkSync(backupPath);
    }
  }
} else {
  console.log('  ⚠ Client index not found, skipping client bundle');
}

console.log('\n✅ Build completed!');

// Helper function to copy directory recursively
function copyRecursiveSync(src, dest) {
  const exists = fs.existsSync(src);
  const stats = exists && fs.statSync(src);
  const isDirectory = exists && stats.isDirectory();
  
  if (isDirectory) {
    if (!fs.existsSync(dest)) {
      fs.mkdirSync(dest, { recursive: true });
    }
    fs.readdirSync(src).forEach(childItemName => {
      copyRecursiveSync(
        path.join(src, childItemName),
        path.join(dest, childItemName)
      );
    });
  } else {
    fs.copyFileSync(src, dest);
  }
}
