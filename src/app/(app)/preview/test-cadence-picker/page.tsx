"use client";

/**
 * CadencePicker Visual Test Page
 *
 * Demonstrates all 5 tier-aware scenarios for the CadencePicker component.
 */

import * as React from "react";
import { CadencePicker } from "@/components/watch/CadencePicker";
import type { CadenceType } from "@/contracts/watch";
import type { SubscriptionTier } from "@/lib/tier/limits";

export default function TestCadencePickerPage() {
  const [scenario1Value, setScenario1Value] =
    React.useState<CadenceType>("manual");
  const [scenario2Value, setScenario2Value] =
    React.useState<CadenceType>("manual");
  const [scenario3Value, setScenario3Value] =
    React.useState<CadenceType>("weekly");
  const [scenario4Value, setScenario4Value] =
    React.useState<CadenceType>("manual");
  const [scenario5Value, setScenario5Value] =
    React.useState<CadenceType>("manual");

  return (
    <div className="container mx-auto max-w-6xl space-y-12 py-8">
      <div>
        <h1 className="mb-2 text-3xl font-bold">
          CadencePicker Component Test
        </h1>
        <p className="text-muted-foreground">
          Visual demonstration of all 5 tier-aware scenarios
        </p>
      </div>

      {/* Scenario 1: Free User */}
      <section className="space-y-4 rounded-lg border p-6">
        <div>
          <h2 className="text-xl font-semibold">Scenario 1: Free User</h2>
          <p className="text-sm text-muted-foreground">
            0 daily, 0 weekly slots - Only manual available with upgrade banner
          </p>
        </div>
        <CadencePicker
          value={scenario1Value}
          onChange={setScenario1Value}
          tierContext={{
            tier: "free" as SubscriptionTier,
            dailySlotsUsed: 0,
            dailySlotsMax: 0,
            weeklySlotsUsed: 0,
            weeklySlotsMax: 0,
          }}
        />
      </section>

      {/* Scenario 2: Paid with Slots Available */}
      <section className="space-y-4 rounded-lg border p-6">
        <div>
          <h2 className="text-xl font-semibold">
            Scenario 2: Paid with Slots Available
          </h2>
          <p className="text-sm text-muted-foreground">
            Starter: 0/1 daily, 2/4 weekly - All options selectable
          </p>
        </div>
        <CadencePicker
          value={scenario2Value}
          onChange={setScenario2Value}
          tierContext={{
            tier: "starter" as SubscriptionTier,
            dailySlotsUsed: 0,
            dailySlotsMax: 1,
            weeklySlotsUsed: 2,
            weeklySlotsMax: 4,
          }}
        />
      </section>

      {/* Scenario 3: Daily Full, Weekly Available */}
      <section className="space-y-4 rounded-lg border p-6">
        <div>
          <h2 className="text-xl font-semibold">
            Scenario 3: Daily Full, Weekly Available
          </h2>
          <p className="text-sm text-muted-foreground">
            Starter: 1/1 daily (full), 2/4 weekly - Daily disabled with guidance
            banner
          </p>
        </div>
        <CadencePicker
          value={scenario3Value}
          onChange={setScenario3Value}
          tierContext={{
            tier: "starter" as SubscriptionTier,
            dailySlotsUsed: 1,
            dailySlotsMax: 1,
            weeklySlotsUsed: 2,
            weeklySlotsMax: 4,
          }}
        />
      </section>

      {/* Scenario 4: All Slots Full (Pro) */}
      <section className="space-y-4 rounded-lg border p-6">
        <div>
          <h2 className="text-xl font-semibold">
            Scenario 4: All Slots Full (Pro)
          </h2>
          <p className="text-sm text-muted-foreground">
            Pro: 5/5 daily, 20/20 weekly - Both disabled with upgrade option
          </p>
        </div>
        <CadencePicker
          value={scenario4Value}
          onChange={setScenario4Value}
          tierContext={{
            tier: "pro" as SubscriptionTier,
            dailySlotsUsed: 5,
            dailySlotsMax: 5,
            weeklySlotsUsed: 20,
            weeklySlotsMax: 20,
          }}
        />
      </section>

      {/* Scenario 5: Business Tier at Max */}
      <section className="space-y-4 rounded-lg border p-6">
        <div>
          <h2 className="text-xl font-semibold">
            Scenario 5: Business Tier at Max
          </h2>
          <p className="text-sm text-muted-foreground">
            Business: 15/15 daily, 85/85 weekly - No upgrade option (already top
            tier)
          </p>
        </div>
        <CadencePicker
          value={scenario5Value}
          onChange={setScenario5Value}
          tierContext={{
            tier: "business" as SubscriptionTier,
            dailySlotsUsed: 15,
            dailySlotsMax: 15,
            weeklySlotsUsed: 85,
            weeklySlotsMax: 85,
          }}
        />
      </section>
    </div>
  );
}
