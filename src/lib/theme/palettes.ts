/**
 * Palette metadata for theme switching
 * Based on design-theme.md color palettes
 */

export const PALETTES = [
  {
    id: "teal",
    label: "Deep Teal",
    description: "Analytical Clarity",
    dataAttr: undefined, // Default palette, no data attribute needed
  },
  {
    id: "indigo",
    label: "Midnight Indigo",
    description: "Strategic Authority",
    dataAttr: "indigo",
  },
  {
    id: "slate",
    label: "Obsidian Slate",
    description: "Quiet Power",
    dataAttr: "slate",
  },
] as const;

export type PaletteId = (typeof PALETTES)[number]["id"];

export const DEFAULT_PALETTE: PaletteId = "teal";
