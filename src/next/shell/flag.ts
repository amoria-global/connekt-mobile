/**
 * The new look, before it is finished. On a developer's computer only, so that no release can ever show an app that is half old and half new.
 * EXPO_PUBLIC_LOOK=old brings the present look back there, for proving the upgrade of Expo with it (docs/overhaul). This switch goes away
 * with the release of 3.0.0.
 */
export const NEXT: boolean = __DEV__ && process.env.NODE_ENV !== 'test' && process.env.EXPO_PUBLIC_LOOK !== 'old';
