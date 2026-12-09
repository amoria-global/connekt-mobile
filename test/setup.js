// expo-notifications 58 subscribes to a native "notification received" event the moment it is imported, and the test
// environment's stand-in for that native module hands back no subscription, so the first setNotificationHandler call
// threw "handleSubscription.remove is not a function". Give the stand-in a subscription that can be removed.
jest.mock('expo-notifications/build/NotificationsHandlerModule', () => ({
  __esModule: true,
  default: { addListener: () => ({ remove: () => {} }), handleNotificationAsync: async () => {} },
}));
