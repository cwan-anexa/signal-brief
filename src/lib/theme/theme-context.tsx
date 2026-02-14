"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { PALETTES, type PaletteId, DEFAULT_PALETTE } from "./palettes";

type Theme = "light" | "dark";

type ThemeContextType = {
  theme: Theme;
  palette: PaletteId;
  setTheme: (theme: Theme) => void;
  setPalette: (palette: PaletteId) => void;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const THEME_STORAGE_KEY = "theme-mode";
const PALETTE_STORAGE_KEY = "theme-palette";

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>("light");
  const [palette, setPaletteState] = useState<PaletteId>(DEFAULT_PALETTE);
  const [mounted, setMounted] = useState(false);

  // Initialize from localStorage on mount
  useEffect(() => {
    try {
      const storedTheme = localStorage.getItem(THEME_STORAGE_KEY) as Theme;
      const storedPalette = localStorage.getItem(
        PALETTE_STORAGE_KEY
      ) as PaletteId;

      if (storedTheme === "dark" || storedTheme === "light") {
        setThemeState(storedTheme);
      }

      if (storedPalette && PALETTES.find((p) => p.id === storedPalette)) {
        setPaletteState(storedPalette);
      }
    } catch (error) {
      console.error("Failed to read theme from localStorage:", error);
    }

    setMounted(true);
  }, []);

  // Apply theme changes to DOM
  useEffect(() => {
    if (!mounted) return;

    const root = document.documentElement;

    // Apply dark mode class
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }

    // Persist to localStorage
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch (error) {
      console.error("Failed to save theme to localStorage:", error);
    }
  }, [theme, mounted]);

  // Apply palette changes to DOM
  useEffect(() => {
    if (!mounted) return;

    const root = document.documentElement;
    const paletteConfig = PALETTES.find((p) => p.id === palette);

    // Apply data-palette attribute
    if (paletteConfig?.dataAttr) {
      root.setAttribute("data-palette", paletteConfig.dataAttr);
    } else {
      root.removeAttribute("data-palette");
    }

    // Persist to localStorage
    try {
      localStorage.setItem(PALETTE_STORAGE_KEY, palette);
    } catch (error) {
      console.error("Failed to save palette to localStorage:", error);
    }
  }, [palette, mounted]);

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme);
  };

  const setPalette = (newPalette: PaletteId) => {
    setPaletteState(newPalette);
  };

  const toggleTheme = () => {
    setThemeState((prev) => (prev === "light" ? "dark" : "light"));
  };

  return (
    <ThemeContext.Provider
      value={{ theme, palette, setTheme, setPalette, toggleTheme }}
    >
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
