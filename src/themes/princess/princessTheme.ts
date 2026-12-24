import {defineTheme} from '@astryxdesign/core/theme';
import {themePalette} from '@astryxdesign/core/palette';
import {neutralTheme} from '@astryxdesign/theme-neutral/built';

/**
 * Princess Glamour Hub: Neutral's quiet greys with the brand gold as the accent.
 * Light mode is ivory paper; dark mode is near-black. The gold fill keeps black
 * text in both modes (white on #F1D871 fails contrast).
 */
export const princessTheme = defineTheme({
  name: 'princess',
  extends: neutralTheme,
  palette: themePalette({
    accent: '#f1d871',
    neutral: '#8a8478',
    recipe: 'astryx-oklch-v2',
  }),
  typography: {
    body: {family: 'var(--font-sans)', fallbacks: 'ui-sans-serif, system-ui, sans-serif'},
    heading: {family: 'var(--font-cormorant)', fallbacks: 'Georgia, serif'},
  },
  tokens: {
    '--color-accent': ['#f1d871', '#f1d871'],
    '--color-on-accent': ['#000000', '#000000'],
    '--color-text-accent': ['#7a5f0c', '#f1d871'],
    '--color-icon-accent': ['#7a5f0c', '#f1d871'],
    '--color-background-body': ['#faf7f0', '#000000'],
  },
});
