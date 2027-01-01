import { NEXT } from '@/next/shell/flag';

/**
 * Measurements several floating things must agree on: the tab bar, the round add button, and the global Help button
 * that sits above both. One place, so they cannot drift apart.
 */

/**
 * Height of the floating glass tab bar (icon and label both shown). It floats above the home
 * indicator, so its bottom offset comes on top of this.
 */
export const BAR_CONTENT_HEIGHT = NEXT ? 104 : 64;

/** The round add button's own placement above where a tab bar would be. */
export const TAB_BAR_HEIGHT = 64;
export const TAB_BAR_MARGIN = 20;
export const FAB_SIZE = 56;
export const FAB_RIGHT = 20;
