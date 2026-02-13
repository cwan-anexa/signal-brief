import { type DigestResponse } from "@/contracts/digest";
import { DigestHeader } from "@/components/DigestHeader";
import { DevelopmentCard } from "@/components/DevelopmentCard";

interface DigestViewProps {
  digest: DigestResponse;
}

export function DigestView({ digest }: DigestViewProps) {

  return (
    <>
      <DigestHeader digest={digest} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {digest.developments.map((development) => (
          <DevelopmentCard key={development.id} development={development} digestId={digest.id} />
        ))}
      </div>
    </>
  );
}
