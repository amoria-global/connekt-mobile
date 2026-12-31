/**
 * Dynamic layer over app.json. Everything static stays in app.json; this adds only what must come from the build
 * environment.
 *
 * Meta (Facebook) App Events: the config plugin is applied only when both META_APP_ID and META_CLIENT_TOKEN are set
 * in the EAS build environment (expo.dev, project environment variables, or the `env` of an eas.json profile). The
 * App ID and client token are not secrets (Meta ships them inside every app that uses its SDK), but they belong to the
 * Meta app that the business owns, so they are not hard-coded here. A build without them simply has no Meta SDK
 * configuration, and `src/features/analytics/meta.ts` does nothing.
 *
 * The SDK is not started at launch (isAutoInitEnabled is false): meta.ts starts it after the iPhone tracking question.
 * See docs/META_SDK.md.
 */
module.exports = ({ config }) => {
  // The separate "Connekyt Dev" app on the team's phones (preview/README.md). A store build never sets this.
  if (process.env.APP_VARIANT === 'development') return require('./preview/devApp')(config);

  const appID = (process.env.META_APP_ID || '').trim();
  const clientToken = (process.env.META_CLIENT_TOKEN || '').trim();
  if (!appID || !clientToken) return config;

  const trackingText =
    'Connekyt uses your device identifier to measure which of our adverts led you to install the app. It never sees your name, photos, messages or payments.';

  return {
    ...config,
    // meta.ts only starts the SDK when this is true, so a build made without the IDs never touches the native module.
    extra: { ...(config.extra || {}), metaAppEvents: true },
    plugins: [
      ...(config.plugins || []),
      [
        'expo-tracking-transparency',
        { userTrackingPermission: trackingText },
      ],
      [
        'react-native-fbsdk-next',
        {
          appID,
          clientToken,
          displayName: 'Connekyt',
          scheme: `fb${appID}`,
          advertiserIDCollectionEnabled: false,
          autoLogAppEventsEnabled: true,
          isAutoInitEnabled: false,
          iosUserTrackingPermission: trackingText,
        },
      ],
    ],
  };
};
