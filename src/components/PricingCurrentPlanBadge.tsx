"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { useSupabaseClient } from "@/lib/supabase/browser";
import { PricingTable } from "@/components/PricingTable";

interface Props {
  returnUrl?: string;
}

/**
 * Client wrapper for PricingTable that self-fetches the authenticated user's
 * current subscription tier. Enables the pricing page to be statically rendered
 * with ISR while still showing the "Current Plan" badge for logged-in users.
 */
export function PricingTableWithCurrentPlan({ returnUrl }: Props) {
  const { isSignedIn } = useAuth();
  const supabase = useSupabaseClient();
  const [currentTier, setCurrentTier] = useState<string | null>(null);

  useEffect(() => {
    if (!isSignedIn) return;

    supabase
      .from("profiles")
      .select("subscription_tier")
      .single()
      .then(({ data }) => {
        setCurrentTier(data?.subscription_tier ?? null);
      });
  }, [isSignedIn, supabase]);

  return <PricingTable currentTier={currentTier} returnUrl={returnUrl} />;
}
