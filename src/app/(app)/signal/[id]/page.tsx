import { SignalDetailContent } from "./SignalDetailContent";

export default async function SignalPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ digestId?: string; briefId?: string }>;
}) {
  const { id } = await params;
  const { digestId, briefId } = await searchParams;
  const resolvedBriefId = briefId ?? digestId;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <SignalDetailContent signalId={id} briefId={resolvedBriefId} />
    </div>
  );
}
