/**
 * "Connekyt Dev": the app that updates live from a computer and stands beside the real Connekyt on a phone.
 *
 * It has its own name, icon and ids, so it can never replace the real app, take its links, or receive its updates. What belongs
 * to the ids of the real app is taken out: the website's app links, the Firebase files (they name the real ids, and an Android build
 * stops when they do not match), Meta's advert measuring, and updates over the air.
 */
const IDS = { ios: 'com.connekyt.app.dev', android: 'com.amoria.connekyt.app.dev' };

module.exports = function devApp(config) {
  const { associatedDomains, googleServicesFile: _plist, ...ios } = config.ios || {};
  const { intentFilters, googleServicesFile: _json, ...android } = config.android || {};
  return {
    ...config,
    name: 'Connekyt Dev',
    scheme: 'connekytdev',
    icon: './assets/preview/icon.png',
    updates: { enabled: false },
    ios: {
      ...ios,
      bundleIdentifier: IDS.ios,
      // The computer answers without a certificate, on its own network and through the tunnel.
      infoPlist: { ...ios.infoPlist, NSAppTransportSecurity: { NSAllowsArbitraryLoads: true } },
    },
    android: { ...android, package: IDS.android, adaptiveIcon: { foregroundImage: './assets/preview/adaptive-icon.png', backgroundColor: '#0B111D' } },
    // The usual link to a computer is made from the project's name, which the real app has as well: a scanned code could have opened that.
    plugins: [...(config.plugins || []), ['expo-dev-client', { addGeneratedScheme: false }]],
    extra: { ...config.extra, devApp: true },
  };
};
module.exports.IDS = IDS;
