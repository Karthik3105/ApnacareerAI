const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

const defaultBlockList = Array.isArray(config.resolver.blockList)
  ? config.resolver.blockList
  : config.resolver.blockList
  ? [config.resolver.blockList]
  : [];

// Exclude large native Android build folders and git from Metro's file watcher on Windows
config.resolver.blockList = [
  ...defaultBlockList,
  /.*\/android\/app\/build\/.*/,
  /.*\\android\\app\\build\\.*/,
  /.*\/android\/.gradle\/.*/,
  /.*\\android\\\.gradle\\.*/,
  /.*\/android\/build\/.*/,
  /.*\\android\\build\\.*/,
];

module.exports = config;
