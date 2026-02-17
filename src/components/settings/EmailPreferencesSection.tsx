"use client";

import { useState } from "react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

interface EmailPreferencesSectionProps {
  emailDeliveryEnabled: boolean;
  subscriptionTier: string;
}

export function EmailPreferencesSection({
  emailDeliveryEnabled,
  subscriptionTier,
}: EmailPreferencesSectionProps) {
  const isPro = subscriptionTier !== "free";
  const [enabled, setEnabled] = useState(emailDeliveryEnabled);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  async function handleToggle(checked: boolean) {
    setLoading(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/settings/email-preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emailDeliveryEnabled: checked }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message ?? "Failed to update preference");
      }

      setEnabled(data.data.emailDeliveryEnabled);
      setFeedback({ type: "success", message: "Email preference saved." });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Something went wrong.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      className="rounded-lg bg-white p-6 shadow-sm"
      data-testid="email-preferences-loaded"
    >
      <h2 className="mb-4 text-lg font-semibold text-gray-900">
        Email Preferences
      </h2>

      <div className="flex items-center justify-between gap-4">
        <div>
          <Label
            htmlFor="email-toggle"
            className="text-sm font-medium text-gray-700"
          >
            Daily email briefings
          </Label>
          <p className="mt-0.5 text-sm text-gray-500">
            {isPro
              ? "Receive a bundled daily email with all your active tracker digests."
              : "Upgrade to Pro for daily email briefings."}
          </p>
        </div>

        <Switch
          id="email-toggle"
          data-testid="email-toggle"
          checked={enabled}
          disabled={!isPro || loading}
          onCheckedChange={handleToggle}
          aria-label="Toggle daily email briefings"
        />
      </div>

      {feedback && (
        <p
          className={`mt-3 text-sm ${
            feedback.type === "success" ? "text-green-600" : "text-red-600"
          }`}
        >
          {feedback.message}
        </p>
      )}
    </section>
  );
}
