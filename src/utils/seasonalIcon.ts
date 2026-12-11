/**
 * The Christmas app icon is the build's own (primary) icon, so a phone shows it from the first launch. The normal
 * icon ships inside the same build as the alternate icon "ClassicIcon". After the last festive day the app switches
 * itself back the next time it is opened. A phone that is not opened after that day keeps the festive icon until it is.
 *
 * The icon is native, so this only works on a build that contains `expo-alternate-app-icons`. On an older build, on
 * web and in tests the module is missing and every call here quietly does nothing.
 */

/** The festive icon is shown through 5 January 2027, local time. From the 6th the normal icon is restored. */
export const FESTIVE_ICON_ENDS = new Date(2027, 0, 6, 0, 0, 0, 0);

/** The name the alternate-icon plugin gives the normal icon (`classic-icon` becomes `ClassicIcon`). */
export const CLASSIC_ICON_NAME = 'ClassicIcon';

export function festiveIconExpired(now: Date = new Date()): boolean {
  return now.getTime() >= FESTIVE_ICON_ENDS.getTime();
}

type IconModule = {
  supportsAlternateIcons: boolean;
  getAppIconName: () => string | null;
  setAlternateAppIcon: (name: string | null) => Promise<string | null>;
};

function loadIconModule(): IconModule | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const m = require('expo-alternate-app-icons') as IconModule;
    return m && m.supportsAlternateIcons ? m : null;
  } catch {
    return null;
  }
}

/**
 * Restores the normal icon once the festive period is over. Returns true when it switched the icon. Safe to call on
 * every launch: it does nothing before the end date, when the normal icon is already showing, or when the native
 * module is not in this build.
 */
export async function restoreClassicIconWhenFestiveEnds(
  now: Date = new Date(),
  load: () => IconModule | null = loadIconModule,
): Promise<boolean> {
  if (!festiveIconExpired(now)) return false;
  const icons = load();
  if (!icons) return false;
  try {
    if (icons.getAppIconName() === CLASSIC_ICON_NAME) return false;
    await icons.setAlternateAppIcon(CLASSIC_ICON_NAME);
    return true;
  } catch {
    // The icon is cosmetic. A refused switch is tried again on the next launch.
    return false;
  }
}
