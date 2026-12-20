const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '..');
const packagesDir = path.resolve(workspaceRoot, 'packages');

const config = getDefaultConfig(projectRoot);

// Watch ../packages when shared monorepo packages are introduced without breaking single-app builds.
const fs = require('fs');
if (fs.existsSync(packagesDir)) {
  config.watchFolders = [packagesDir];
}

config.resolver.nodeModulesPaths = [path.resolve(projectRoot, 'node_modules')];

module.exports = config;
