// Learn more: https://docs.expo.dev/guides/customizing-metro/
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// While developing, the pretend server answers at the same address as the app's code (preview/README.md). An export never runs this.
if (process.env.EXPO_PUBLIC_PREVIEW !== 'off') {
  config.server = { ...config.server, enhanceMiddleware: (metro) => require('./preview/server')(metro) };
}

module.exports = config;
