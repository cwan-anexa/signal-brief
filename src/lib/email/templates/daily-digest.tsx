import {
  Body,
  Button,
  Container,
  Head,
  Hr,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";

export interface EmailDevelopment {
  title: string;
  shareUrl: string;
  significance?: string;
  actionHint?: string;
  importance: "high" | "medium" | "low";
  sourceCount: number;
}

export interface TrackerDigest {
  trackerTitle: string;
  trackerShareUrl: string;
  developments: EmailDevelopment[];
  overflowCount: number;
}

export interface DailyDigestEmailProps {
  digestsWithTrackers: TrackerDigest[];
  topLineSignificance?: string;
  totalSignalCount: number;
  topHeadline: string;
  watchCount: number;
  appUrl?: string;
  unsubscribeUrl?: string;
  dateFormatted: string;
}

const FONT_FAMILY =
  "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

const COLOR = {
  bodyBg: "#F7F8FA",
  deepTeal: "#0F4C5C",
  amber: "#D97706",
  textPrimary: "#1A1A2E",
  textSecondary: "#64748B",
  cardBg: "#FFFFFF",
  border: "#E2E8F0",
  topLineBg: "#F0F7F7",
};

export function DailyDigestEmail({
  digestsWithTrackers,
  topLineSignificance,
  totalSignalCount,
  watchCount,
  appUrl = "https://signalbrief.com",
  unsubscribeUrl,
  dateFormatted,
}: DailyDigestEmailProps) {
  const previewText =
    topLineSignificance
      ? topLineSignificance.slice(0, 100)
      : `Your daily brief for ${dateFormatted}`;

  const showTopLine =
    !!topLineSignificance && watchCount >= 2;

  return (
    <Html lang="en">
      <Head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta name="color-scheme" content="light dark" />
        <style>{`
          @media (prefers-color-scheme: dark) {
            .email-body { background-color: #1a1a2e !important; }
            .email-container { background-color: #16213e !important; }
            .text-primary { color: #e0e0e0 !important; }
            .text-secondary { color: #a0a0a0 !important; }
          }
        `}</style>
      </Head>

      <Preview>{previewText}</Preview>

      <Body
        className="email-body"
        style={{
          fontFamily: FONT_FAMILY,
          backgroundColor: COLOR.bodyBg,
          margin: "0",
          padding: "0",
        }}
      >
        <Container
          className="email-container"
          style={{
            backgroundColor: COLOR.cardBg,
            maxWidth: "600px",
            margin: "0 auto",
          }}
        >
          {/* ── Header ── */}
          <Section
            style={{
              backgroundColor: COLOR.deepTeal,
              padding: "32px 24px 28px",
              textAlign: "center",
            }}
          >
            <Text
              style={{
                fontFamily: FONT_FAMILY,
                fontSize: "26px",
                fontWeight: "700",
                color: "#FFFFFF",
                margin: "0 0 4px 0",
                letterSpacing: "-0.5px",
              }}
            >
              SignalBrief
            </Text>
            <Text
              style={{
                fontFamily: FONT_FAMILY,
                fontSize: "13px",
                color: "rgba(255,255,255,0.75)",
                margin: "0 0 12px 0",
              }}
            >
              {dateFormatted}
            </Text>
            <Text
              style={{
                fontFamily: FONT_FAMILY,
                fontSize: "11px",
                fontWeight: "600",
                color: "rgba(255,255,255,0.6)",
                letterSpacing: "1.5px",
                textTransform: "uppercase",
                margin: "0",
              }}
            >
              {totalSignalCount} SIGNALS ACROSS {watchCount} WATCHES
            </Text>
          </Section>

          {/* ── TOP LINE ── */}
          {showTopLine && (
            <Section style={{ padding: "0 24px" }}>
              <div
                style={{
                  backgroundColor: COLOR.topLineBg,
                  borderLeft: `4px solid ${COLOR.deepTeal}`,
                  padding: "16px 20px",
                  margin: "24px 0 0 0",
                  borderRadius: "0 6px 6px 0",
                }}
              >
                <Text
                  style={{
                    fontFamily: FONT_FAMILY,
                    fontSize: "10px",
                    fontWeight: "700",
                    color: COLOR.deepTeal,
                    letterSpacing: "1.5px",
                    textTransform: "uppercase",
                    margin: "0 0 8px 0",
                  }}
                >
                  Top Line
                </Text>
                <Text
                  className="text-primary"
                  style={{
                    fontFamily: FONT_FAMILY,
                    fontSize: "15px",
                    color: COLOR.textPrimary,
                    lineHeight: "1.6",
                    margin: "0",
                  }}
                >
                  {topLineSignificance}
                </Text>
              </div>
            </Section>
          )}

          {/* ── Per-Watch Sections ── */}
          <Section style={{ padding: "24px 24px 0" }}>
            {digestsWithTrackers.map((tracker, trackerIndex) => {
              const highSignals = tracker.developments
                .filter((d) => (d.importance ?? "medium") === "high")
                .slice(0, 2);
              const mediumSignals = tracker.developments
                .filter((d) => (d.importance ?? "medium") === "medium")
                .slice(0, 2);

              return (
                <div key={trackerIndex} style={{ marginBottom: "32px" }}>
                  {/* Watch title */}
                  <Text
                    style={{
                      fontFamily: FONT_FAMILY,
                      fontSize: "18px",
                      fontWeight: "700",
                      color: COLOR.textPrimary,
                      margin: "0 0 16px 0",
                      paddingBottom: "10px",
                      borderBottom: `2px solid ${COLOR.border}`,
                    }}
                  >
                    <Link
                      href={tracker.trackerShareUrl}
                      style={{
                        color: COLOR.textPrimary,
                        textDecoration: "none",
                      }}
                    >
                      {tracker.trackerTitle}
                    </Link>
                  </Text>

                  {/* HIGH IMPACT signals */}
                  {highSignals.length > 0 && (
                    <div style={{ marginBottom: "12px" }}>
                      <Text
                        style={{
                          fontFamily: FONT_FAMILY,
                          fontSize: "10px",
                          fontWeight: "700",
                          color: COLOR.amber,
                          letterSpacing: "1.5px",
                          textTransform: "uppercase",
                          margin: "0 0 8px 0",
                        }}
                      >
                        High Impact
                      </Text>
                      {highSignals.map((signal, i) => (
                        <div
                          key={i}
                          style={{
                            borderLeft: `3px solid ${COLOR.amber}`,
                            paddingLeft: "14px",
                            marginBottom: "14px",
                          }}
                        >
                          <Text
                            style={{
                              fontFamily: FONT_FAMILY,
                              fontSize: "15px",
                              fontWeight: "600",
                              color: COLOR.textPrimary,
                              lineHeight: "1.4",
                              margin: "0 0 6px 0",
                            }}
                          >
                            <Link
                              href={signal.shareUrl}
                              style={{
                                color: COLOR.textPrimary,
                                textDecoration: "none",
                              }}
                            >
                              {signal.title}
                            </Link>
                          </Text>
                          {signal.significance && (
                            <Text
                              className="text-secondary"
                              style={{
                                fontFamily: FONT_FAMILY,
                                fontSize: "13px",
                                color: COLOR.textSecondary,
                                lineHeight: "1.5",
                                margin: "0 0 6px 0",
                              }}
                            >
                              {signal.significance}
                            </Text>
                          )}
                          {signal.actionHint && (
                            <Text
                              style={{
                                fontFamily: FONT_FAMILY,
                                fontSize: "13px",
                                fontWeight: "600",
                                color: COLOR.textPrimary,
                                margin: "0 0 6px 0",
                              }}
                            >
                              → {signal.actionHint}
                            </Text>
                          )}
                          <Text
                            style={{
                              fontFamily: FONT_FAMILY,
                              fontSize: "11px",
                              color: COLOR.textSecondary,
                              backgroundColor: COLOR.border,
                              display: "inline-block",
                              padding: "2px 8px",
                              borderRadius: "4px",
                              margin: "0",
                            }}
                          >
                            {signal.sourceCount} sources
                          </Text>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* UPDATES signals */}
                  {mediumSignals.length > 0 && (
                    <div style={{ marginBottom: "12px" }}>
                      <Text
                        style={{
                          fontFamily: FONT_FAMILY,
                          fontSize: "10px",
                          fontWeight: "700",
                          color: COLOR.textSecondary,
                          letterSpacing: "1.5px",
                          textTransform: "uppercase",
                          margin: "0 0 8px 0",
                        }}
                      >
                        Updates
                      </Text>
                      {mediumSignals.map((signal, i) => (
                        <div
                          key={i}
                          style={{
                            paddingLeft: "14px",
                            marginBottom: "14px",
                          }}
                        >
                          <Text
                            style={{
                              fontFamily: FONT_FAMILY,
                              fontSize: "14px",
                              fontWeight: "500",
                              color: COLOR.textPrimary,
                              lineHeight: "1.4",
                              margin: "0 0 6px 0",
                            }}
                          >
                            <Link
                              href={signal.shareUrl}
                              style={{
                                color: COLOR.textPrimary,
                                textDecoration: "none",
                              }}
                            >
                              {signal.title}
                            </Link>
                          </Text>
                          {signal.significance && (
                            <Text
                              className="text-secondary"
                              style={{
                                fontFamily: FONT_FAMILY,
                                fontSize: "13px",
                                color: COLOR.textSecondary,
                                lineHeight: "1.5",
                                margin: "0 0 6px 0",
                              }}
                            >
                              {signal.significance}
                            </Text>
                          )}
                          <Text
                            style={{
                              fontFamily: FONT_FAMILY,
                              fontSize: "11px",
                              color: COLOR.textSecondary,
                              backgroundColor: COLOR.border,
                              display: "inline-block",
                              padding: "2px 8px",
                              borderRadius: "4px",
                              margin: "0",
                            }}
                          >
                            {signal.sourceCount} sources
                          </Text>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Overflow link */}
                  {tracker.overflowCount > 0 && (
                    <Text
                      style={{
                        fontFamily: FONT_FAMILY,
                        fontSize: "13px",
                        color: COLOR.deepTeal,
                        margin: "8px 0 0 0",
                      }}
                    >
                      <Link
                        href={tracker.trackerShareUrl}
                        style={{
                          color: COLOR.deepTeal,
                          textDecoration: "none",
                          fontWeight: "500",
                        }}
                      >
                        and {tracker.overflowCount} more signals →
                      </Link>
                    </Text>
                  )}

                  {/* Section divider */}
                  {trackerIndex < digestsWithTrackers.length - 1 && (
                    <Hr
                      style={{
                        borderColor: COLOR.border,
                        margin: "24px 0 0 0",
                      }}
                    />
                  )}
                </div>
              );
            })}
          </Section>

          {/* ── Footer ── */}
          <Section
            style={{
              backgroundColor: "#F1F5F9",
              borderTop: `1px solid ${COLOR.border}`,
              padding: "28px 24px",
              textAlign: "center",
            }}
          >
            {/* CTA button */}
            <Button
              href={`${appUrl}/trackers`}
              style={{
                backgroundColor: COLOR.deepTeal,
                color: "#FFFFFF",
                fontFamily: FONT_FAMILY,
                fontSize: "14px",
                fontWeight: "600",
                padding: "12px 28px",
                borderRadius: "6px",
                textDecoration: "none",
                display: "inline-block",
                marginBottom: "20px",
              }}
            >
              View all watches in SignalBrief
            </Button>

            {/* Forwarded-recipient line */}
            <Text
              style={{
                fontFamily: FONT_FAMILY,
                fontSize: "13px",
                color: COLOR.textSecondary,
                margin: "0 0 12px 0",
              }}
            >
              New to SignalBrief?{" "}
              <Link
                href={appUrl}
                style={{
                  color: COLOR.deepTeal,
                  textDecoration: "none",
                  fontWeight: "500",
                }}
              >
                Start with 50+ free watches
              </Link>
            </Text>

            {/* Links row */}
            <Text
              style={{
                fontFamily: FONT_FAMILY,
                fontSize: "12px",
                color: COLOR.textSecondary,
                margin: "0 0 16px 0",
              }}
            >
              <Link
                href={`${appUrl}/settings`}
                style={{
                  color: COLOR.textSecondary,
                  textDecoration: "none",
                }}
              >
                Manage preferences
              </Link>
              {unsubscribeUrl && (
                <>
                  {" "}|{" "}
                  <Link
                    href={unsubscribeUrl}
                    style={{
                      color: COLOR.textSecondary,
                      textDecoration: "none",
                    }}
                  >
                    Unsubscribe
                  </Link>
                </>
              )}
            </Text>

            {/* Copyright */}
            <Text
              style={{
                fontFamily: FONT_FAMILY,
                fontSize: "11px",
                color: COLOR.textSecondary,
                margin: "0",
              }}
            >
              © 2026 SignalBrief
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
