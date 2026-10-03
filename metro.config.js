const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Disable Watchman on Windows (Watchman is not installed, causing watch mode timeout)
config.resolver.useWatchman = false;

module.exports = config;

