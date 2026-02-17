"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { AlertCircle, Coins, TrendingUp } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface CreditBalance {
  remaining: number;
  monthly_allowance: number;
  reset_date: string | null;
}

interface CreditBalanceProps {
  className?: string;
  showUpgradePrompt?: boolean;
}

/**
 * Credit Balance Component
 *
 * Displays user's current Flex Credits balance in the header.
 *
 * Features:
 * - Real-time credit balance
 * - Color-coded warning states (low credits)
 * - Upgrade prompt for free tier / low balance
 * - Next reset date for paid tiers
 *
 * States:
 * - Loading: Fetching balance
 * - Error: Failed to load
 * - Success: Display balance with appropriate styling
 */
export function CreditBalance({
  className,
  showUpgradePrompt = true,
}: CreditBalanceProps) {
  const [balance, setBalance] = useState<CreditBalance | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchBalance() {
      try {
        const response = await fetch("/api/credits/balance");

        if (!response.ok) {
          if (response.status === 401) {
            // User not authenticated - don't show error
            setLoading(false);
            return;
          }
          throw new Error("Failed to fetch credit balance");
        }

        const data = await response.json();
        setBalance(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        setLoading(false);
      }
    }

    fetchBalance();
  }, []);

  // Don't render anything if user is not authenticated
  if (!loading && !balance && !error) {
    return null;
  }

  // Loading state
  if (loading) {
    return (
      <div className={cn("flex items-center gap-2", className)}>
        <Spinner className="size-4" />
        <span className="text-sm text-muted-foreground">Loading credits...</span>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className={cn("flex items-center gap-2 text-destructive", className)}>
        <AlertCircle className="size-4" />
        <span className="text-sm">Failed to load credits</span>
      </div>
    );
  }

  // No balance data
  if (!balance) {
    return null;
  }

  // Determine warning state
  const isLow = balance.remaining <= 20;
  const isCritical = balance.remaining <= 5;
  const isFree = balance.monthly_allowance === 0;

  return (
    <div className={cn("flex items-center gap-3", className)}>
      {/* Credit Display */}
      <div className="flex items-center gap-2">
        <Coins
          className={cn(
            "size-5",
            isCritical
              ? "text-destructive"
              : isLow
                ? "text-status-warning"
                : "text-muted-foreground"
          )}
        />
        <div className="flex flex-col">
          <span
            className={cn(
              "text-sm font-medium",
              isCritical
                ? "text-destructive"
                : isLow
                  ? "text-status-warning"
                  : "text-foreground"
            )}
          >
            {balance.remaining} credits
          </span>
          {balance.reset_date && (
            <span className="text-xs text-muted-foreground">
              Resets {new Date(balance.reset_date).toLocaleDateString()}
            </span>
          )}
          {isFree && (
            <span className="text-xs text-muted-foreground">
              Lifetime credits
            </span>
          )}
        </div>
      </div>

      {/* Upgrade Prompt */}
      {showUpgradePrompt && (isFree || isLow) && (
        <Link href="/pricing?returnUrl=/trackers">
          <Button
            variant={isCritical ? "default" : "outline"}
            size="sm"
            className="gap-2"
          >
            <TrendingUp className="size-4" />
            {isFree ? "Upgrade" : "Get More"}
          </Button>
        </Link>
      )}
    </div>
  );
}

/**
 * Compact Credit Balance for mobile/small spaces
 */
export function CreditBalanceCompact({ className }: { className?: string }) {
  const [balance, setBalance] = useState<CreditBalance | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchBalance() {
      try {
        const response = await fetch("/api/credits/balance");
        if (response.ok) {
          const data = await response.json();
          setBalance(data);
        }
      } catch {
        // Silently fail
      } finally {
        setLoading(false);
      }
    }

    fetchBalance();
  }, []);

  if (loading || !balance) {
    return null;
  }

  const isLow = balance.remaining <= 20;
  const isCritical = balance.remaining <= 5;

  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      <Coins
        className={cn(
          "size-4",
          isCritical
            ? "text-destructive"
            : isLow
              ? "text-status-warning"
              : "text-muted-foreground"
        )}
      />
      <span
        className={cn(
          "text-sm font-medium",
          isCritical
            ? "text-destructive"
            : isLow
              ? "text-status-warning"
              : "text-foreground"
        )}
      >
        {balance.remaining}
      </span>
    </div>
  );
}
