import CreateTrackerForm from "./CreateTrackerForm";

// Force dynamic rendering for pages with client components
export const dynamic = 'force-dynamic';

export default function CreateTrackerPage() {
  return <CreateTrackerForm />;
}
