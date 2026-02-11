"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

interface SubscriptionManagementProps {
  customerId: string;
  subscriptionId: string | null;
  tier: string;
}

export function SubscriptionManagement({
  customerId,
  subscriptionId,
  tier,
}: SubscriptionManagementProps) {
  const [isLoading, setIsLoading] = useState(false);

  const handleManageSubscription = async () => {
    setIsLoading(true);

    try {
      const response = await fetch("/api/stripe/create-portal-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();

      if (data.success && data.url) {
        window.location.href = data.url;
      } else {
        console.error("Failed to create portal session:", data.message);
        alert("Failed to open billing portal. Please try again.");
        setIsLoading(false);
      }
    } catch (error) {
      console.error("Error creating portal session:", error);
      alert("Failed to open billing portal. Please try again.");
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-600">
        Manage your subscription, update payment methods, view invoices, or
        cancel your subscription.
      </p>
      <Button
        onClick={handleManageSubscription}
        disabled={isLoading}
        variant="outline"
      >
        {isLoading ? "Loading..." : "Manage Subscription"}
      </Button>
    </div>
  );
}
