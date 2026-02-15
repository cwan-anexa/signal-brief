interface OnboardingHeaderProps {
  currentStep: 1 | 2;
  totalSteps: 2;
}

export function OnboardingHeader({
  currentStep,
  totalSteps,
}: OnboardingHeaderProps) {
  return (
    <div
      className="sticky top-0 z-50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border/40"
      data-testid="onboarding-header"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
        <div className="text-lg font-semibold tracking-tight text-foreground">
          SignalBrief
        </div>
        <div className="text-sm text-muted-foreground">
          Step {currentStep} of {totalSteps}
        </div>
      </div>
    </div>
  );
}
