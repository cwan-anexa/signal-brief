"use client";

import { ShieldAlert } from "lucide-react";
import type { ViolationCategory } from "@/contracts/content-validation";

interface ContentPolicyGuidanceProps {
  /** Which variant to display */
  variant: "guidance" | "error";
  /** Violation category (only used when variant="error") */
  category?: ViolationCategory;
  /** Custom guidance text (optional, for lighter guidance like CloneTrackerModal) */
  guidanceText?: string;
  /** ID for aria-describedby linking */
  id?: string;
}

export function ContentPolicyGuidance({
  variant,
  category,
  guidanceText,
  id,
}: ContentPolicyGuidanceProps) {
  if (variant === "error" && category) {
    return (
      <div id={id} role="alert" className="flex items-start gap-1.5 mt-1.5">
        <ShieldAlert
          className="h-3.5 w-3.5 text-destructive shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <p className="text-xs text-destructive">
          {getViolationMessage(category)}
        </p>
      </div>
    );
  }

  return (
    <div
      id={id}
      role="note"
      aria-label="Content policy guidance"
      className="flex items-start gap-1.5 mt-1.5"
    >
      <ShieldAlert
        className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0 mt-0.5"
        aria-hidden="true"
      />
      <p className="text-xs text-muted-foreground/60">
        {guidanceText ??
          "Use general descriptions. Avoid personal data, confidential figures, or system instructions."}
      </p>
    </div>
  );
}

function getViolationMessage(category: ViolationCategory): string {
  switch (category) {
    case "personal_info":
      return "This may contain personal information. Please remove any email addresses, phone numbers, or IDs.";
    case "confidential_data":
      return "This may contain confidential business data. Please use general descriptions instead.";
    case "prompt_injection":
      return "This input doesn't match expected content. Please describe what you want to track.";
    case "harmful_content":
      return "This may contain inappropriate content. Please rephrase your description.";
    default:
      return "This input doesn't meet our content guidelines. Please review and rephrase.";
  }
}
