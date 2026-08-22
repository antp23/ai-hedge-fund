/**
 * Ideal Nutrition brand theme.
 *
 * Palette sampled from idealnutritionnow.com (Shopify theme CSS):
 * greens #14702c / #30783b (the leaf identity + health/eco accents),
 * brand CTA yellow #f7ca00 (--colors_secondary), ink #252223,
 * mint accent #45bea6, washes #ddfaf4 / #ecf1d9. Site type is
 * Montserrat + Hanson Bold; the app uses system faces for the MVP.
 * Kept as a single token layer so the app can be shown white-labeled
 * by swapping this file.
 */

export const palette = {
  green700: '#14702c',
  green600: '#30783b',
  green100: '#ecf1d9',
  mint500: '#45bea6',
  mint100: '#ddfaf4',
  ink900: '#141414',
  ink800: '#252223',
  ink600: '#5b5b5b',
  ink400: '#8d8d8d',
  ink200: '#e4e4e0',
  paper: '#ffffff',
  cream: '#faf9f4',
  danger: '#b3402a',
  warning: '#c98a12',
  gold: '#f7ca00',
} as const;

export const theme = {
  colors: {
    primary: palette.green700,
    primarySoft: palette.green100,
    accent: palette.mint500,
    accentSoft: palette.mint100,
    background: palette.cream,
    surface: palette.paper,
    text: palette.ink800,
    textMuted: palette.ink600,
    textFaint: palette.ink400,
    border: palette.ink200,
    danger: palette.danger,
    warning: palette.warning,
    gold: palette.gold,
    onPrimary: palette.paper,
  },
  radius: { sm: 8, md: 12, lg: 16, xl: 24, pill: 999 },
  spacing: (n: number) => n * 4,
  text: {
    hero: { fontSize: 28, fontWeight: '800' as const, letterSpacing: -0.5 },
    title: { fontSize: 20, fontWeight: '700' as const },
    heading: { fontSize: 16, fontWeight: '700' as const },
    body: { fontSize: 15, fontWeight: '400' as const },
    label: { fontSize: 13, fontWeight: '600' as const },
    caption: { fontSize: 12, fontWeight: '500' as const },
  },
  shadow: {
    card: {
      shadowColor: '#141414',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 8,
      elevation: 2,
    },
  },
} as const;

export type Theme = typeof theme;

/** Category display metadata, ordered as the site orders its menu. */
export const categoryMeta: Record<
  string,
  { label: string; short: string; emoji: string }
> = {
  traditional: { label: 'Traditional', short: 'Traditional', emoji: '🍽️' },
  keto: { label: 'Keto', short: 'Keto', emoji: '🥑' },
  paleo: { label: 'Paleo', short: 'Paleo', emoji: '🥩' },
  'vegan-vegetarian': { label: 'Vegan & Vegetarian', short: 'Vegan/Veg', emoji: '🌱' },
  breakfast: { label: 'Breakfast', short: 'Breakfast', emoji: '🍳' },
  'comfort-cravings': { label: 'Comfort Cravings', short: 'Comfort', emoji: '🧀' },
  'protein-by-the-oz': { label: 'Protein by the Oz', short: 'Protein', emoji: '💪' },
  parfaits: { label: 'Parfaits', short: 'Parfaits', emoji: '🫐' },
  juices: { label: 'Cold-Pressed Juices', short: 'Juices', emoji: '🥤' },
};
