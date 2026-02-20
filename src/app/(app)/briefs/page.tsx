/**
 * Briefs Management Page
 *
 * Displays user's briefs with automation slot assignments.
 * Allows creating, editing, and scheduling briefs.
 */

import { BriefsContent } from "./BriefsContent";

export const metadata = {
  title: "My Briefs",
  description: "Manage your briefs and automation schedules",
};

export default function BriefsPage() {
  return (
    <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <BriefsContent />
    </div>
  );
}
