/** Two libraries each bring a resolver for tests, and jest takes only one: React Native's for everything, and the animation library's for itself. */
const native = require('@react-native/jest-preset/jest/resolver');
const worklets = require('react-native-worklets/jest/resolver');

module.exports = (request, options) =>
  request.includes('react-native-worklets') || options.basedir.includes('react-native-worklets') ? worklets(request, options) : native(request, options);
