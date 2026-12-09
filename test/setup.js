// expo-notifications 58 subscribes to a native "notification received" event the moment it is imported, and the test
// environment's stand-in for that native module hands back no subscription, so the first setNotificationHandler call
// threw "handleSubscription.remove is not a function". Give the stand-in a subscription that can be removed.
jest.mock('expo-notifications/build/NotificationsHandlerModule', () => ({
  __esModule: true,
  default: { addListener: () => ({ remove: () => {} }), handleNotificationAsync: async () => {} },
}));

// In the test environment the app counts as running inside Expo Go, so expo-notifications prints its "push was removed
// from Expo Go" warning at import. In a node-environment test that console call touches a lazily installed global
// outside any test and fails the whole suite. The warning is about Expo Go only and means nothing here.
jest.mock('expo-notifications/build/warnOfExpoGoPushUsage', () => ({ warnOfExpoGoPushUsage: () => {} }));

// Expo's "winter" runtime installs fetch, URL, structuredClone, the DOM classes of React Native 0.88 and friends as lazy globals that load their code on first
// touch. A first touch that lands outside a test (an import-time log, a promise that settles after the file ran) throws
// "You are trying to `require` a file outside of the scope of the test code" and fails the suite before it starts.
// Touching them here, while the environment is still being set up, loads them in scope.
for (const name of ['fetch', 'URL', 'URLSearchParams', 'structuredClone', 'TextDecoder', 'TextDecoderStream', 'TextEncoderStream', 'DOMException', 'DOMRect', 'DOMRectReadOnly', 'DOMRectList', 'HTMLCollection', 'NodeList', 'Node', 'Document', 'CharacterData', 'Text', 'Element', 'HTMLElement', 'Event', 'EventTarget', 'CustomEvent', '__ExpoImportMetaRegistry']) {
  try {
    void globalThis[name];
  } catch {
    /* absent in this environment */
  }
}

// react-native-safe-area-context 5.11 no longer answers useSafeAreaInsets without a provider in tests; its own mock does.
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
