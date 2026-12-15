import { useWindowDimensions } from 'react-native';

/**
 * From this window width up (laptops, desktops, TVs) the app switches to its desktop layout:
 * a side rail instead of the bottom tab bar, and screens laid out in columns.
 * Phones and portrait tablets stay below it and keep the mobile layout unchanged.
 */
export const WIDE_MIN_WIDTH = 1024;

/** Content width of desktop screens; wider lines get hard to read even on a TV. */
export const WIDE_CONTENT_MAX = 1180;

/** Content width of desktop feeds: wider than a phone, still one easy-to-follow column. */
export const FEED_CONTENT_MAX = 720;

/** Content width of the mobile layout and of desktop screens that read best as one column. */
export const NARROW_CONTENT_MAX = 560;

export function useWide(): boolean {
  const { width } = useWindowDimensions();
  return width >= WIDE_MIN_WIDTH;
}
