"use client";

import {
  createContext,
  useContext,
  type ReactNode,
} from "react";
import { getConfiguredPalette, type PaletteId } from "./palettes";

type ThemeContextType = {
  palette: PaletteId; // read-only, from env var
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

// Palette is server-controlled via env var — constant for the lifetime of the app
const palette = getConfiguredPalette();

export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <ThemeContext.Provider value={{ palette }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
