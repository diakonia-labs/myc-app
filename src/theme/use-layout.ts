import { useWindowDimensions } from 'react-native';

// Penpot only has mobile (390 px) and desktop (1280 px) screens. These are the
// widths where the desktop version starts to fit.
const SIDEBAR_MIN_WIDTH = 768;
const BRAND_PANEL_MIN_WIDTH = 1024;

/** Room for the sidebar: tablets and desktop windows. */
export function useWideLayout(): boolean {
  return useWindowDimensions().width >= SIDEBAR_MIN_WIDTH;
}

/** Room for the brand panel next to the welcome form. */
export function useBrandPanelLayout(): boolean {
  return useWindowDimensions().width >= BRAND_PANEL_MIN_WIDTH;
}
