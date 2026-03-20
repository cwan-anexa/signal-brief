import { Signal } from "@/contracts/digest";
import { DigestDevelopmentCardV2 } from "./DigestDevelopmentCardV2";
import { DigestMobileListItem } from "./DigestMobileListItem";
import { InlineCTA } from "@/components/brief/InlineCTA";

interface DigestDevelopmentListV2Props {
  developments: (Signal & { importance?: "high" | "medium" | "low" })[];
  briefId: string;
  viewContext: { mode: "authenticated" } | { mode: "anonymous" };
  totalSources: number;
}

export function DigestDevelopmentListV2({
  developments,
  briefId,
  viewContext,
  totalSources,
}: DigestDevelopmentListV2Props) {
  const highImpact = developments.filter((dev) => dev.importance === "high");
  const updates = developments.filter((dev) => dev.importance !== "high");
  const allSameTier = highImpact.length === 0 || updates.length === 0;

  const showInlineCTA = viewContext.mode === "anonymous";
  const inlineCTAPosition = developments.length >= 3 ? 2 : developments.length;

  return (
    <div data-testid="digest-development-list-v2">
      {/* Desktop view (>=768px): Full cards with ACTION only on high-impact */}
      <div className="hidden md:block space-y-3">
        {allSameTier ? (
          <>
            {developments.map((development, index) => (
              <div key={development.id}>
                <DigestDevelopmentCardV2
                  id={development.id}
                  title={development.title}
                  bullets={development.bullets}
                  significance={development.significance}
                  actionHint={development.actionHint}
                  sourceCount={development.sourceCount}
                  importance={development.importance}
                  briefId={briefId}
                  showAction={development.importance === "high"}
                />
                {showInlineCTA && index + 1 === inlineCTAPosition && (
                  <InlineCTA totalSources={totalSources} />
                )}
              </div>
            ))}
          </>
        ) : (
          <>
            {highImpact.length > 0 && (
              <div data-testid="digest-section-high-impact">
                <div className="flex items-center gap-2 mb-3">
                  <div className="border-l-2 border-highlight pl-2">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-highlight">
                      High Impact
                    </h2>
                  </div>
                </div>
                <div className="space-y-3">
                  {highImpact.map((development, index) => (
                    <div key={development.id}>
                      <DigestDevelopmentCardV2
                        id={development.id}
                        title={development.title}
                        bullets={development.bullets}
                        significance={development.significance}
                        actionHint={development.actionHint}
                        sourceCount={development.sourceCount}
                        importance={development.importance}
                        briefId={briefId}
                        showAction={true}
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
              <div
                data-testid="digest-section-updates"
                className={highImpact.length > 0 ? "mt-8" : ""}
              >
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
                        <DigestDevelopmentCardV2
                          id={development.id}
                          title={development.title}
                          bullets={development.bullets}
                          significance={development.significance}
                          actionHint={development.actionHint}
                          sourceCount={development.sourceCount}
                          importance={development.importance}
                          briefId={briefId}
                          showAction={false}
                        />
                        {showInlineCTA &&
                          globalIndex + 1 === inlineCTAPosition && (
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

      {/* Mobile view (<768px): Compact list items */}
      <div className="block md:hidden">
        {allSameTier ? (
          <>
            {developments.map((development, index) => (
              <div key={development.id}>
                <DigestMobileListItem
                  id={development.id}
                  title={development.title}
                  significance={development.significance}
                  sourceCount={development.sourceCount}
                  importance={development.importance}
                  briefId={briefId}
                />
                {showInlineCTA && index + 1 === inlineCTAPosition && (
                  <InlineCTA totalSources={totalSources} />
                )}
              </div>
            ))}
          </>
        ) : (
          <>
            {highImpact.length > 0 && (
              <div data-testid="digest-section-high-impact-mobile">
                <div className="flex items-center gap-2 mb-2 px-4">
                  <div className="border-l-2 border-highlight pl-2">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-highlight">
                      High Impact
                    </h2>
                  </div>
                </div>
                {highImpact.map((development, index) => (
                  <div key={development.id}>
                    <DigestMobileListItem
                      id={development.id}
                      title={development.title}
                      significance={development.significance}
                      sourceCount={development.sourceCount}
                      importance={development.importance}
                      briefId={briefId}
                    />
                    {showInlineCTA && index + 1 === inlineCTAPosition && (
                      <InlineCTA totalSources={totalSources} />
                    )}
                  </div>
                ))}
              </div>
            )}

            {updates.length > 0 && (
              <div
                data-testid="digest-section-updates-mobile"
                className={highImpact.length > 0 ? "mt-4" : ""}
              >
                <div className="mb-2 px-4">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Updates
                  </h2>
                </div>
                {updates.map((development, index) => {
                  const globalIndex = highImpact.length + index;
                  return (
                    <div key={development.id}>
                      <DigestMobileListItem
                        id={development.id}
                        title={development.title}
                        significance={development.significance}
                        sourceCount={development.sourceCount}
                        importance={development.importance}
                        briefId={briefId}
                      />
                      {showInlineCTA &&
                        globalIndex + 1 === inlineCTAPosition && (
                          <InlineCTA totalSources={totalSources} />
                        )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
