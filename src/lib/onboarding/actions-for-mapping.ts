/**
 * Role-to-actions-for persona mapping
 * Maps user roles to relevant "actions-for" options in watch configuration
 */

export const ACTIONS_FOR_MAPPING: Record<string, string[]> = {
  Executive: ["CEO", "CFO", "COO", "Executive Team"],
  Manager: ["Manager", "Director", "Team Lead"],
  "Individual Contributor": ["Individual Contributor", "Team Member"],
  Analyst: ["Analyst", "Research Team"],
  Consultant: ["Consultant", "Client Team"],
  Engineer: ["Engineer", "Technical Lead", "Engineering Team"],
  Designer: ["Designer", "Product Team", "Design Team"],
  Other: ["Executive", "Manager", "Team"],
};

/**
 * Returns actions-for options based on user's role
 * Falls back to "Other" options if role is null or not found
 */
export function getActionsForOptions(role: string | null): string[] {
  return (
    ACTIONS_FOR_MAPPING[role ?? "Other"] ?? ACTIONS_FOR_MAPPING["Other"]
  );
}
