"use client";

import { useTheme } from "@/lib/theme/theme-context";
import { Switch } from "@/components/ui/switch";
import { PALETTES } from "@/lib/theme/palettes";
import { Label } from "@/components/ui/label";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export function ThemeSettings() {
  const { theme, palette, setTheme, setPalette } = useTheme();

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

      {/* Color Palette Selector */}
      <div className="space-y-3">
        <Label>Color Palette</Label>
        <div className="grid grid-cols-1 gap-2">
          {PALETTES.map((p) => (
            <button
              key={p.id}
              onClick={() => setPalette(p.id)}
              className={cn(
                "flex items-center justify-between rounded-lg border p-3 text-left transition-colors hover:bg-muted/50",
                palette === p.id && "border-primary bg-primary/5"
              )}
              aria-label={`Select ${p.label} palette`}
              aria-pressed={palette === p.id}
            >
              <div>
                <p className="font-medium">{p.label}</p>
                <p className="text-sm text-muted-foreground">
                  {p.description}
                </p>
              </div>
              {palette === p.id && (
                <Check className="h-5 w-5 text-primary" aria-hidden="true" />
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
