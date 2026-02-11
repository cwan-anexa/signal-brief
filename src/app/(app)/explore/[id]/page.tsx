/**
 * Curated Tracker Detail Page
 *
 * Shows full details of a curated tracker including:
 * - Tracker information
 * - Latest digest content
 * - Clone button with tier enforcement
 */

import { Suspense } from "react";
import { CuratedTrackerDetail } from "./CuratedTrackerDetail";

interface PageProps {
  params: Promise<{
    id: string;
  }>;
  searchParams: Promise<{
    action?: string;
  }>;
}

export default async function CuratedTrackerPage({
  params,
  searchParams,
}: PageProps) {
  const { id } = await params;
  const { action } = await searchParams;

  return (
    <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <Suspense fallback={<div>Loading tracker...</div>}>
        <CuratedTrackerDetail trackerId={id} action={action} />
      </Suspense>
    </div>
  );
}
