/**
 * ThemeHydration component
 *
 * Applies theme (dark mode + palette) before React hydrates to prevent
 * FOUC (Flash of Unstyled Content).
 *
 * This script runs synchronously in the <head> before the page renders.
 * Dark mode is user-controlled (localStorage). Palette is server-controlled (env var).
 */
import { PALETTES, getConfiguredPalette } from "@/lib/theme/palettes";

export function ThemeHydration() {
  const palette = getConfiguredPalette();
  const paletteConfig = PALETTES.find((p) => p.id === palette);
  const dataAttr = paletteConfig?.dataAttr;

  const hydrationScript = `
    (function() {
      try {
        const theme = localStorage.getItem('theme-mode');

        // Apply dark mode class (user-controlled)
        if (theme === 'dark') {
          document.documentElement.classList.add('dark');
        }

        // Apply palette (server-controlled, embedded at render time)
        ${dataAttr ? `document.documentElement.setAttribute('data-palette', '${dataAttr}');` : "// Default palette (teal) — no data-palette attribute"}
      } catch (e) {
        // Fail silently - will default to light mode + configured palette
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
