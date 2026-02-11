/**
 * Trackers Management Page
 *
 * Displays user's trackers with automation slot assignments.
 * Allows creating, editing, and scheduling trackers.
 */

import { TrackersContent } from "./TrackersContent";

export const metadata = {
  title: "My Trackers",
  description: "Manage your news trackers and automation schedules",
};

export default function TrackersPage() {
  return (
    <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <TrackersContent />
    </div>
  );
}
