import { SignalChatContent } from "./SignalChatContent";

export default async function SignalChatPage({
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
    <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl">
        <SignalChatContent signalId={id} briefId={resolvedBriefId} />
      </div>
    </div>
  );
}
