export type ViolationCategory =
  | "personal_info"
  | "confidential_data"
  | "prompt_injection"
  | "harmful_content"
  | "generic";

export interface ContentViolation {
  field: string;
  category: ViolationCategory;
}

export interface ContentValidationResult {
  valid: boolean;
  violations: ContentViolation[];
}
