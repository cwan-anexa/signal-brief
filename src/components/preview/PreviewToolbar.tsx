"use client";

import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  PreviewFlags,
  getAllPreviewFlags,
  setPreviewFlag,
  isPreviewEnabled,
  isPreviewModeEnabled,
  enablePreviewMode,
  disablePreviewMode,
  type PreviewFlagKey,
} from "@/lib/preview/feature-flags";
import { PALETTES, type PaletteId } from "@/lib/theme/palettes";

const PALETTE_STORAGE_KEY = "theme-palette";

/**
 * Developer toolbar for toggling preview feature flags
 *
 * Features:
 * - Floating button (bottom-left) to open controls
 * - Lists all feature flags with toggle checkboxes
 * - Uses localStorage for local overrides (dev-only)
 * - Only visible when NEXT_PUBLIC_ENABLE_PREVIEW=true and NODE_ENV=development
 *
 * Usage:
 * Add to root layout (src/app/layout.tsx):
 * ```tsx
 * import { PreviewToolbar } from "@/components/preview/PreviewToolbar";
 *
 * export default function RootLayout({ children }) {
 *   return (
 *     <html>
 *       <body>
 *         {children}
 *         <PreviewToolbar />
 *       </body>
 *     </html>
 *   );
 * }
 * ```
 */
export function PreviewToolbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [previewModeActive, setPreviewModeActive] = useState(false);
  const [flags, setFlags] = useState<Record<PreviewFlagKey, boolean>>(
    {} as any
  );
  const [currentPalette, setCurrentPalette] = useState<PaletteId>("teal");

  useEffect(() => {
    if (!isPreviewEnabled()) return;

    // Load initial state
    setPreviewModeActive(isPreviewModeEnabled());
    setFlags(getAllPreviewFlags());

    // Load current palette
    const storedPalette = localStorage.getItem(
      PALETTE_STORAGE_KEY
    ) as PaletteId | null;
    if (storedPalette && PALETTES.find((p) => p.id === storedPalette)) {
      setCurrentPalette(storedPalette);
    }

    // Listen for changes
    const handleChange = () => {
      setPreviewModeActive(isPreviewModeEnabled());
      setFlags(getAllPreviewFlags());
    };

    const handlePaletteChange = () => {
      const storedPalette = localStorage.getItem(
        PALETTE_STORAGE_KEY
      ) as PaletteId | null;
      if (storedPalette && PALETTES.find((p) => p.id === storedPalette)) {
        setCurrentPalette(storedPalette);
      }
    };

    window.addEventListener("storage", handleChange);
    window.addEventListener("preview-flag-change", handleChange);
    window.addEventListener("palette-change", handlePaletteChange);

    return () => {
      window.removeEventListener("storage", handleChange);
      window.removeEventListener("preview-flag-change", handleChange);
      window.removeEventListener("palette-change", handlePaletteChange);
    };
  }, []);

  // Hide in production or if preview not enabled
  if (!isPreviewEnabled()) return null;
  if (process.env.NODE_ENV === "production") return null;

  const togglePreviewMode = (enabled: boolean) => {
    if (enabled) {
      enablePreviewMode();
    } else {
      disablePreviewMode();
    }
    // Reload to apply middleware routing
    window.location.reload();
  };

  const toggleFlag = (key: PreviewFlagKey) => {
    const newValue = !flags[key];
    setPreviewFlag(key, newValue);
    setFlags({ ...flags, [key]: newValue });

    // Emit custom event for same-tab reactivity
    window.dispatchEvent(new Event("preview-flag-change"));
  };

  const changePalette = (paletteId: PaletteId) => {
    const palette = PALETTES.find((p) => p.id === paletteId);
    if (!palette) return;

    // Update localStorage
    localStorage.setItem(PALETTE_STORAGE_KEY, paletteId);
    setCurrentPalette(paletteId);

    // Update DOM
    if (palette.dataAttr) {
      document.documentElement.setAttribute("data-palette", palette.dataAttr);
    } else {
      document.documentElement.removeAttribute("data-palette");
    }

    // Emit custom event
    window.dispatchEvent(new Event("palette-change"));
  };

  const resetAll = () => {
    // Reset component flags
    Object.values(PreviewFlags).forEach((key) => {
      setPreviewFlag(key, false);
    });
    // Disable preview mode
    disablePreviewMode();
    // Reset palette to default
    changePalette("teal");
    window.location.reload();
  };

  const enabledFlagCount = Object.values(flags).filter(Boolean).length;
  const totalActiveCount = enabledFlagCount + (previewModeActive ? 1 : 0);

  return (
    <>
      {/* Toggle button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-4 left-4 z-50 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-colors hover:bg-primary/90"
        title="Preview Controls"
        aria-label="Toggle preview controls"
      >
        {isOpen ? (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
              clipRule="evenodd"
            />
          </svg>
        ) : (
          <div className="relative">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-6 w-6"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z"
                clipRule="evenodd"
              />
            </svg>
            {totalActiveCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold">
                {totalActiveCount}
              </span>
            )}
          </div>
        )}
      </button>

      {/* Toolbar panel */}
      {isOpen && (
        <Card className="fixed bottom-20 left-4 z-50 max-h-[32rem] w-80 overflow-auto p-4 shadow-2xl">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-bold">Preview Controls</h3>
            <span className="rounded-full bg-primary/10 px-2 py-1 text-xs font-bold text-primary">
              DEV ONLY
            </span>
          </div>

          <div className="mb-4 rounded-md bg-yellow-50 p-3 text-xs text-yellow-800">
            <p className="font-semibold">💡 Preview System:</p>
            <ul className="mt-1 space-y-1 pl-4">
              <li>
                • <strong>Page-level:</strong> Routes to /preview/* pages
              </li>
              <li>
                • <strong>Component-level:</strong> Swaps individual components
              </li>
              <li>• Changes persist across refreshes</li>
            </ul>
          </div>

          {/* MASTER TOGGLE - Page-level routing */}
          <div className="mb-4 rounded-lg border-2 border-primary/30 bg-primary/5 p-3">
            <div className="mb-2 flex items-center justify-between">
              <div>
                <div className="font-semibold text-foreground">
                  Preview Mode
                </div>
                <div className="text-xs text-muted-foreground">
                  Routes to /preview/* pages
                </div>
              </div>
              <input
                type="checkbox"
                checked={previewModeActive}
                onChange={(e) => togglePreviewMode(e.target.checked)}
                className="h-5 w-5 cursor-pointer accent-primary"
              />
            </div>
            {previewModeActive && (
              <div className="mt-2 rounded bg-primary/10 px-2 py-1 text-xs text-primary">
                ✓ Full page previews active
              </div>
            )}
          </div>

          {/* PALETTE SWITCHER - Theme palette selection */}
          <div className="mb-2 text-sm font-semibold text-muted-foreground">
            Color Palette
          </div>
          <div className="mb-4 space-y-2 rounded-lg border border-accent/30 bg-accent/5 p-3">
            {PALETTES.map((palette) => (
              <div key={palette.id} className="flex items-center gap-3">
                <input
                  type="radio"
                  id={`palette-${palette.id}`}
                  name="palette"
                  value={palette.id}
                  checked={currentPalette === palette.id}
                  onChange={() => changePalette(palette.id)}
                  className="h-4 w-4 cursor-pointer accent-accent"
                />
                <label
                  htmlFor={`palette-${palette.id}`}
                  className="flex-1 cursor-pointer text-sm"
                >
                  <div className="font-medium">{palette.label}</div>
                  <div className="text-xs text-muted-foreground">
                    {palette.description}
                  </div>
                </label>
              </div>
            ))}
          </div>

          {/* COMPONENT FLAGS - Component-level toggles */}
          <div className="mb-2 text-sm font-semibold text-muted-foreground">
            Component Flags
          </div>
          <div className="mb-4 space-y-2">
            {Object.entries(PreviewFlags).map(([name, key]) => (
              <div
                key={key}
                className="flex items-center justify-between rounded-md p-3 transition-colors hover:bg-muted"
              >
                <label className="flex-1 cursor-pointer text-sm font-medium">
                  {name.replace(/_/g, " ")}
                </label>
                <input
                  type="checkbox"
                  checked={flags[key] || false}
                  onChange={() => toggleFlag(key)}
                  className="h-4 w-4 cursor-pointer"
                />
              </div>
            ))}
          </div>

          <div className="mt-4 space-y-2 border-t pt-4">
            <Button
              onClick={resetAll}
              variant="outline"
              className="w-full text-xs"
            >
              🔄 Reset All & Reload
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              Flags stored in localStorage
            </p>
          </div>
        </Card>
      )}
    </>
  );
}
