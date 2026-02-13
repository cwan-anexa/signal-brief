import { KeyDevelopment } from "@/contracts/digest";
import { DigestDevelopmentCard } from "./DigestDevelopmentCard";
import { InlineCTA } from "./InlineCTA";

interface DigestDevelopmentListProps {
  developments: (KeyDevelopment & { importance?: "high" | "medium" | "low" })[];
  digestId: string;
  viewContext: { mode: "authenticated" } | { mode: "anonymous" };
  totalSources: number;
}

export function DigestDevelopmentList({
  developments,
  digestId,
  viewContext,
  totalSources,
}: DigestDevelopmentListProps) {
  // Group developments by importance
  const highImpact = developments.filter((dev) => dev.importance === "high");
  const updates = developments.filter((dev) => dev.importance !== "high");

  // Check if all developments have the same tier (no grouping needed)
  const allSameTier = highImpact.length === 0 || updates.length === 0;

  // Determine where to place inline CTA (anonymous only)
  const showInlineCTA = viewContext.mode === "anonymous";
  const inlineCTAPosition = developments.length >= 3 ? 2 : developments.length;

  return (
    <div data-testid="digest-development-list" className="space-y-3">
      {allSameTier ? (
        // Flat list - no section headers
        <>
          {developments.map((development, index) => (
            <div key={development.id}>
              <DigestDevelopmentCard
                id={development.id}
                title={development.title}
                bullets={development.bullets}
                significance={development.significance}
                actionHint={development.actionHint}
                sourceCount={development.sourceCount}
                importance={development.importance}
                digestId={digestId}
              />
              {showInlineCTA && index + 1 === inlineCTAPosition && (
                <InlineCTA totalSources={totalSources} />
              )}
            </div>
          ))}
        </>
      ) : (
        // Grouped by importance
        <>
          {highImpact.length > 0 && (
            <div data-testid="digest-section-high-impact">
              <div className="flex items-center gap-2 mb-3">
                <div className="border-l-2 border-amber-500 pl-2">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                    High Impact
                  </h2>
                </div>
              </div>
              <div className="space-y-3">
                {highImpact.map((development, index) => (
                  <div key={development.id}>
                    <DigestDevelopmentCard
                      id={development.id}
                      title={development.title}
                      bullets={development.bullets}
                      significance={development.significance}
                      actionHint={development.actionHint}
                      sourceCount={development.sourceCount}
                      importance={development.importance}
                      digestId={digestId}
                    />
                    {showInlineCTA && index + 1 === inlineCTAPosition && (
                      <InlineCTA totalSources={totalSources} />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {updates.length > 0 && (
            <div data-testid="digest-section-updates" className={highImpact.length > 0 ? "mt-8" : ""}>
              <div className="mb-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Updates
                </h2>
              </div>
              <div className="space-y-3">
                {updates.map((development, index) => {
                  const globalIndex = highImpact.length + index;
                  return (
                    <div key={development.id}>
                      <DigestDevelopmentCard
                        id={development.id}
                        title={development.title}
                        bullets={development.bullets}
                        significance={development.significance}
                        actionHint={development.actionHint}
                        sourceCount={development.sourceCount}
                        importance={development.importance}
                        digestId={digestId}
                      />
                      {showInlineCTA && globalIndex + 1 === inlineCTAPosition && (
                        <InlineCTA totalSources={totalSources} />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
