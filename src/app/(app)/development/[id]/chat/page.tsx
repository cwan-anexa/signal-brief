import { DevelopmentChatContent } from "./DevelopmentChatContent";

export default async function DevelopmentChatPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl">
        <DevelopmentChatContent developmentId={id} />
      </div>
    </div>
  );
}
