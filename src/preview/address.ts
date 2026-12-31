/**
 * Where the preview gets its answers: from the computer that serves the app's code, at the same address, so it works on the same
 * Wi-Fi, over the VPN and through a tunnel without another setting (preview/README.md).
 *
 * Every bundle of a developer's computer is a preview, whatever app it runs in. Real data needs EXPO_PUBLIC_PREVIEW=off, said on purpose.
 * In a release __DEV__ is false, this is null, and nothing here changes anything.
 */
import Constants from 'expo-constants';
import { NativeModules, Platform } from 'react-native';

export const isPreview = __DEV__ && process.env.NODE_ENV !== 'test' && process.env.EXPO_PUBLIC_PREVIEW !== 'off';

/** "http://172.20.10.4:8081" from the address the code came from, or from what Expo says about the computer. */
export function originOf(script: string | null | undefined, host: string | null | undefined): string | null {
  const from = /^(https?:\/\/[^/]+)\//.exec(script ?? '')?.[1];
  if (from) return from;
  return host ? `http://${host.replace(/\/.*$/, '')}` : null;
}

export function previewOrigin(): string {
  if (Platform.OS === 'web') return globalThis.location?.origin ?? 'http://localhost:8081';
  const source = NativeModules.SourceCode as { scriptURL?: string; getConstants?: () => { scriptURL?: string } } | undefined;
  // Without an answer the calls go nowhere. They never fall back to the real server.
  return originOf(source?.getConstants?.().scriptURL ?? source?.scriptURL, Constants.expoConfig?.hostUri) ?? 'http://no-preview-server.invalid';
}

export const PREVIEW_API = '/__pretend/api/remote';
export const PREVIEW_WEB = '/__pretend/web';
