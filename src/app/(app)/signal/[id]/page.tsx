import { SignalDetailContent } from "./SignalDetailContent";

export default async function SignalPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ digestId?: string }>;
}) {
  const { id } = await params;
  const { digestId } = await searchParams;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <SignalDetailContent signalId={id} digestId={digestId} />
    </div>
  );
}
