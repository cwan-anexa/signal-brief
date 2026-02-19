"use client";

import { useTheme } from "@/lib/theme/theme-context";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

export function ThemeSettings() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="space-y-6" data-testid="theme-settings-loaded">
      {/* Dark Mode Toggle */}
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <Label htmlFor="dark-mode">Dark Mode</Label>
          <p className="text-sm text-muted-foreground">
            Toggle between light and dark appearance
          </p>
        </div>
        <Switch
          id="dark-mode"
          checked={theme === "dark"}
          onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
          aria-label="Dark Mode"
        />
      </div>
    </div>
  );
}
