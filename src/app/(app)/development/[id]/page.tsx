import { DevelopmentDetailContent } from "./DevelopmentDetailContent";

export default async function DevelopmentPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ digestId?: string }>;
}) {
  const { id } = await params;
  const { digestId } = await searchParams;

  return (
    <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl">
        <DevelopmentDetailContent developmentId={id} digestId={digestId} />
      </div>
    </div>
  );
}
