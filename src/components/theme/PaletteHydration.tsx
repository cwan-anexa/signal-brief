"use client";

import { useEffect } from "react";
import { PALETTES } from "@/lib/theme/palettes";

const STORAGE_KEY = "theme-palette";

/**
 * PaletteHydration component
 *
 * Hydrates the data-palette attribute on <html> from localStorage
 * to prevent flash of wrong palette on page load.
 *
 * Must run before rendering to avoid FOUC (Flash of Unstyled Content).
 */
export function PaletteHydration() {
  useEffect(() => {
    // This will run on client-side only
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem(STORAGE_KEY);
      const palette = PALETTES.find((p) => p.id === stored);

      if (palette?.dataAttr) {
        document.documentElement.setAttribute(
          "data-palette",
          palette.dataAttr
        );
      } else {
        // Default palette (teal) has no data attribute
        document.documentElement.removeAttribute("data-palette");
      }
    }
  }, []);

  // Inline script to prevent FOUC
  // This runs synchronously before React hydration
  const hydrationScript = `
    (function() {
      try {
        const stored = localStorage.getItem('${STORAGE_KEY}');
        const palettes = ${JSON.stringify(PALETTES)};
        const palette = palettes.find(p => p.id === stored);

        if (palette && palette.dataAttr) {
          document.documentElement.setAttribute('data-palette', palette.dataAttr);
        }
      } catch (e) {
        // Fail silently - will default to teal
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
