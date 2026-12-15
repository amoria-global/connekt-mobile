import Constants from 'expo-constants';
import { AppState, Platform } from 'react-native';

/**
 * Meta (Facebook) App Events: tells Meta when the app is installed and opened, so adverts on Facebook and Instagram can
 * be measured. It sends nothing about the person: no name, email, phone, photos or payments.
 *
 * - Both SDKs are looked up lazily and inside try/catch, so a build that does not carry the native module (every store
 *   build before the one that adds it, and any OTA that lands on one) never crashes on this import. It simply does
 *   nothing there.
 * - The SDK itself is started here, not at launch (`isAutoInitEnabled` is off in the config), so that on iPhone the
 *   tracking question is answered first. Install and activate events are then logged by the SDK on its own.
 * - Without the Meta App ID and client token in the build environment the config plugin is not applied and
 *   app.config.js does not set extra.metaAppEvents, so this file never touches the native module (which would fail
 *   without an App ID).
 * - Nothing here may throw: measurement must never break the app.
 */

type MetaSettings = {
  initializeSDK: () => void;
  setAutoLogAppEventsEnabled: (enabled: boolean) => void;
  setAdvertiserIDCollectionEnabled: (enabled: boolean) => void;
  setAdvertiserTrackingEnabled?: (enabled: boolean) => Promise<boolean>;
};

type Tracking = {
  requestTrackingPermissionsAsync: () => Promise<{ granted: boolean; status?: string }>;
  getTrackingPermissionsAsync: () => Promise<{ granted: boolean; status?: string }>;
};

let started: Promise<boolean> | null = null;

function loadSettings(): MetaSettings | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('react-native-fbsdk-next') as { Settings?: MetaSettings };
    return mod?.Settings ?? null;
  } catch {
    return null;
  }
}

function loadTracking(): Tracking | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-tracking-transparency') as Tracking;
  } catch {
    return null;
  }
}

/** Resolves once the app is in the foreground, which Apple requires before the tracking question can be shown. */
function whenActive(): Promise<void> {
  if (AppState.currentState === 'active') return Promise.resolve();
  return new Promise((resolve) => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') {
        sub.remove();
        resolve();
      }
    });
  });
}

/** Asks the iPhone tracking question when it has not been answered yet, and returns whether tracking is allowed. */
async function iosTrackingAllowed(): Promise<boolean> {
  const att = loadTracking();
  if (!att) return false;
  try {
    const now = await att.getTrackingPermissionsAsync();
    if (now.status === 'undetermined') {
      await whenActive();
      return (await att.requestTrackingPermissionsAsync()).granted;
    }
    return now.granted;
  } catch {
    return false;
  }
}

/**
 * Starts Meta App Events once per launch. Safe to call from anywhere, any number of times; resolves to whether the SDK
 * was started.
 */
export function startMetaAppEvents(): Promise<boolean> {
  if (started) return started;
  started = (async () => {
    if (Platform.OS !== 'ios' && Platform.OS !== 'android') return false;
    if (Constants.expoConfig?.extra?.metaAppEvents !== true) return false;
    const settings = loadSettings();
    if (!settings) return false;
    try {
      const allowed = Platform.OS === 'ios' ? await iosTrackingAllowed() : true;
      // The advertising ID is only collected where the person allowed it (iPhone) or the platform leaves it to the
      // Ads setting (Android).
      if (Platform.OS === 'ios') await settings.setAdvertiserTrackingEnabled?.(allowed);
      settings.setAdvertiserIDCollectionEnabled(allowed);
      settings.setAutoLogAppEventsEnabled(true);
      settings.initializeSDK();
      return true;
    } catch {
      return false;
    }
  })();
  return started;
}

/** Test hook: forget that the SDK was started. */
export function resetMetaForTests(): void {
  started = null;
}
