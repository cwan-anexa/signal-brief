/**
 * ThemeHydration component
 *
 * Applies palette before React hydrates to prevent
 * FOUC (Flash of Unstyled Content).
 *
 * Palette is server-controlled (env var).
 */
import { PALETTES, getConfiguredPalette } from "@/lib/theme/palettes";

export function ThemeHydration() {
  const palette = getConfiguredPalette();
  const paletteConfig = PALETTES.find((p) => p.id === palette);
  const dataAttr = paletteConfig?.dataAttr;

  if (!dataAttr) {
    // Default palette (teal) — no data-palette attribute needed
    return null;
  }

  const hydrationScript = `
    (function() {
      try {
        document.documentElement.setAttribute('data-palette', '${dataAttr}');
      } catch (e) {
        // Fail silently - will default to configured palette
      }
    })();
  `;

  return (
    <script
      dangerouslySetInnerHTML={{ __html: hydrationScript }}
      suppressHydrationWarning
    />
  );
}
