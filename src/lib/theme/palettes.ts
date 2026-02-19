/**
 * Palette metadata for theme switching
 * Based on design-theme.md color palettes
 */

export const PALETTES = [
  {
    id: "teal",
    label: "Deep Teal",
    description: "Analytical Clarity",
    dataAttr: "teal", // Requires explicit attribute (indigo is the CSS default)
  },
  {
    id: "indigo",
    label: "Midnight Indigo",
    description: "Strategic Authority",
    dataAttr: undefined, // CSS default (:root), no data attribute needed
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

export function getConfiguredPalette(): PaletteId {
  const env = process.env.NEXT_PUBLIC_COLOR_THEME;
  return PALETTES.find((p) => p.id === env) ? (env as PaletteId) : DEFAULT_PALETTE;
}
