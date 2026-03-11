"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { OnboardingHeader } from "./OnboardingHeader";
import { ProfileStep, type ProfileData } from "./ProfileStep";
import { FirstWatchStep } from "./FirstWatchStep";
import { getPostOnboardingDestination, getValidatedNext } from "@/lib/routing";

interface OnboardingFlowProps {
  initialProfile: {
    industry: string | null;
    role: string | null;
    companySize: string | null;
    primaryMarket: string | null;
  };
}

export function OnboardingFlow({ initialProfile }: OnboardingFlowProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const validatedNext = getValidatedNext(searchParams);
  const initialDescription = searchParams.get("description");
  const [step, setStep] = useState<1 | 2>(1);
  const [profileData, setProfileData] = useState(initialProfile);

  const handleProfileContinue = async (data: ProfileData) => {
    // Save profile
    try {
      await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          industry: data.industry,
          role: data.role,
          companySize: data.companySize,
          primaryMarket: data.primaryMarket,
        }),
      });
    } catch (error) {
      console.error("Failed to save profile:", error);
    }

    setProfileData({
      industry: data.industry,
      role: data.role,
      companySize: data.companySize,
      primaryMarket: data.primaryMarket,
    });
    setStep(2);
  };

  const handleSkip = () => {
    setStep(2);
  };

  const handleComplete = () => {
    router.push(getPostOnboardingDestination(validatedNext));
  };

  return (
    <div
      className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 pb-16"
      data-testid="onboarding-loaded"
    >
      <OnboardingHeader currentStep={step} totalSteps={2} />
      <div className="mt-8">
        {step === 1 ? (
          <ProfileStep
            initialValues={profileData}
            onContinue={handleProfileContinue}
            onSkip={handleSkip}
          />
        ) : (
          <FirstWatchStep
            profileData={{
              industry: profileData.industry,
              role: profileData.role,
              primaryMarket: profileData.primaryMarket,
            }}
            initialDescription={initialDescription}
            onBack={() => setStep(1)}
            onComplete={handleComplete}
          />
        )}
      </div>
    </div>
  );
}
