/**
 * ThemeHydration component
 *
 * Applies theme (dark mode + palette) before React hydrates to prevent
 * FOUC (Flash of Unstyled Content).
 *
 * This script runs synchronously in the <head> before the page renders.
 */
export function ThemeHydration() {
  const hydrationScript = `
    (function() {
      try {
        const theme = localStorage.getItem('theme-mode');
        const palette = localStorage.getItem('theme-palette');

        // Apply dark mode class
        if (theme === 'dark') {
          document.documentElement.classList.add('dark');
        }

        // Apply palette data attribute (skip 'slate' as it's the default)
        if (palette && palette !== 'slate') {
          document.documentElement.setAttribute('data-palette', palette);
        }
      } catch (e) {
        // Fail silently - will default to light mode + slate palette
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
