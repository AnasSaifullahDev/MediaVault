const { getDefaultConfig } = require('expo/metro-config');
const path = require('node:path');

const config = getDefaultConfig(__dirname);
config.watchFolders = [...new Set([...(config.watchFolders || []), path.resolve(__dirname, '../src')])];
module.exports = config;
/* global require, __dirname, module */
