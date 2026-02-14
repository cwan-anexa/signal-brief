"use client";

import { cn } from "@/lib/utils";

export interface PasswordStrengthIndicatorProps {
  password: string;
  className?: string;
}

/**
 * Password Strength Indicator
 *
 * Visual indicator showing password strength with color-coded bars.
 *
 * Strength criteria:
 * - Weak: < 8 chars
 * - Fair: 8+ chars
 * - Good: 8+ chars + uppercase + number
 * - Strong: 8+ chars + uppercase + number + special char
 */
export function PasswordStrengthIndicator({
  password,
  className,
}: PasswordStrengthIndicatorProps) {
  const strength = getPasswordStrength(password);

  if (!password) return null;

  const strengthConfig = {
    weak: { label: "Weak", color: "bg-destructive", bars: 1 },
    fair: { label: "Fair", color: "bg-status-warning/70", bars: 2 },
    good: { label: "Good", color: "bg-status-warning", bars: 3 },
    strong: { label: "Strong", color: "bg-status-healthy", bars: 4 },
  };

  const config = strengthConfig[strength];

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex gap-1">
        {[1, 2, 3, 4].map((bar) => (
          <div
            key={bar}
            className={cn(
              "h-1 flex-1 rounded-full transition-colors",
              bar <= config.bars ? config.color : "bg-muted"
            )}
          />
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        Password strength: <span className="font-medium">{config.label}</span>
      </p>
    </div>
  );
}

type PasswordStrength = "weak" | "fair" | "good" | "strong";

function getPasswordStrength(password: string): PasswordStrength {
  if (password.length < 8) return "weak";

  const hasUppercase = /[A-Z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(password);

  if (hasUppercase && hasNumber && hasSpecial) return "strong";
  if (hasUppercase && hasNumber) return "good";
  return "fair";
}
