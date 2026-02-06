import {
  Body,
  Button,
  Container,
  Head,
  Hr,
  Html,
  Img,
  Link,
  Preview,
  Row,
  Section,
  Text,
} from "@react-email/components";
import { type KeyDevelopment } from "@/contracts/digest";

interface TrackerDigest {
  trackerTitle: string;
  developments: KeyDevelopment[];
  generatedAt: string;
}

interface DailyDigestEmailProps {
  digestsWithTrackers: TrackerDigest[];
  appUrl?: string;
  unsubscribeUrl?: string;
}

/**
 * Daily bundled email template for multiple tracker digests
 * Combines multiple tracker digests into a single email with tracker sections
 *
 * Design constraints:
 * - Inline styles only (email client compatibility)
 * - Single column layout (mobile-friendly)
 * - Clear tracker separation with subsections
 * - Top 3 developments per tracker
 * - Shows source count badges for multi-source developments
 */
export function DailyDigestEmail({
  digestsWithTrackers,
  appUrl = "https://news-aggregator.example.com",
  unsubscribeUrl,
}: DailyDigestEmailProps) {
  const generatedDate = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const baseStyles = {
    fontFamily:
      "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
  };

  const containerStyles = {
    ...baseStyles,
    backgroundColor: "#ffffff",
    maxWidth: "600px",
    margin: "0 auto",
    padding: "20px 0",
  } as const;

  const headerStyles = {
    backgroundColor: "#0f172a",
    color: "#ffffff",
    padding: "32px 24px",
    textAlign: "center" as const,
  };

  const headerTextStyles = {
    fontSize: "14px",
    fontWeight: "600" as const,
    letterSpacing: "0.5px",
    margin: "0 0 8px 0",
  };

  const titleStyles = {
    fontSize: "32px",
    fontWeight: "700" as const,
    margin: "8px 0 0 0",
    lineHeight: "1.2",
  };

  const subtitleStyles = {
    fontSize: "14px",
    color: "#cbd5e1",
    margin: "8px 0 0 0",
  };

  const contentPaddingStyles = {
    padding: "32px 24px",
  };

  const trackerSectionStyles = {
    marginBottom: "32px",
  };

  const trackerTitleStyles = {
    fontSize: "20px",
    fontWeight: "700" as const,
    color: "#0f172a",
    margin: "0 0 20px 0",
    paddingBottom: "12px",
    borderBottom: "2px solid #e2e8f0",
  };

  const developmentCardStyles = {
    backgroundColor: "#f8fafc",
    border: "1px solid #e2e8f0",
    borderRadius: "8px",
    padding: "20px",
    marginBottom: "16px",
  };

  const developmentTitleStyles = {
    fontSize: "16px",
    fontWeight: "600" as const,
    color: "#0f172a",
    margin: "0 0 12px 0",
    lineHeight: "1.4",
  };

  const sourceBadgeStyles = {
    backgroundColor: "#e2e8f0",
    color: "#64748b",
    fontSize: "11px",
    fontWeight: "600" as const,
    padding: "4px 8px",
    borderRadius: "4px",
    display: "inline-block",
    marginBottom: "12px",
  };

  const bulletListStyles = {
    margin: "12px 0",
    paddingLeft: "20px",
  };

  const bulletItemStyles = {
    fontSize: "13px",
    color: "#334155",
    lineHeight: "1.6",
    margin: "4px 0",
  };

  const sectionLabelStyles = {
    fontSize: "11px",
    fontWeight: "600" as const,
    color: "#64748b",
    margin: "12px 0 6px 0",
    textTransform: "uppercase" as const,
    letterSpacing: "0.5px",
  };

  const whyItMattersStyles = {
    fontSize: "13px",
    color: "#475569",
    lineHeight: "1.6",
    margin: "12px 0",
    paddingLeft: "12px",
    borderLeft: "3px solid #3b82f6",
  };

  const buttonStyles = {
    backgroundColor: "#0f172a",
    color: "#ffffff",
    padding: "12px 24px",
    borderRadius: "6px",
    fontSize: "14px",
    fontWeight: "600" as const,
    textDecoration: "none",
    display: "inline-block",
    marginTop: "24px",
  };

  const footerStyles = {
    backgroundColor: "#f1f5f9",
    padding: "24px",
    textAlign: "center" as const,
    borderTop: "1px solid #e2e8f0",
  };

  const footerTextStyles = {
    fontSize: "12px",
    color: "#64748b",
    margin: "8px 0",
  };

  const footerLinkStyles = {
    color: "#0f172a",
    textDecoration: "none",
  };

  return (
    <Html>
      <Head>
        <title>Your Daily Briefing</title>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      </Head>

      <Preview>Your daily briefing for {generatedDate}</Preview>

      <Body style={baseStyles}>
        <Container style={containerStyles}>
          {/* Header */}
          <Section style={headerStyles}>
            <Text style={headerTextStyles}>📰 DAILY BRIEFING</Text>
            <Text style={titleStyles}>Your Daily Briefing</Text>
            <Text style={subtitleStyles}>Generated on {generatedDate}</Text>
          </Section>

          {/* Main Content */}
          <Section style={contentPaddingStyles}>
            {/* Tracker Sections */}
            {digestsWithTrackers.map((trackerDigest, trackerIndex) => {
              const topDevelopments = trackerDigest.developments.slice(0, 3);

              return (
                <Section key={trackerIndex} style={trackerSectionStyles}>
                  {/* Tracker Title */}
                  <Text style={trackerTitleStyles}>
                    {trackerDigest.trackerTitle}
                  </Text>

                  {/* Developments for this tracker */}
                  {topDevelopments.map((development: KeyDevelopment) => (
                    <Section key={development.id} style={developmentCardStyles}>
                      {/* Development Title */}
                      <Text style={developmentTitleStyles}>{development.title}</Text>

                      {/* Source Count Badge */}
                      {development.sourceCount > 1 && (
                        <Text style={sourceBadgeStyles}>
                          Based on {development.sourceCount} sources
                        </Text>
                      )}

                      {/* Development Image if available */}
                      {development.imageUrl && (
                        <Img
                          src={development.imageUrl}
                          alt={development.title}
                          style={{
                            width: "100%",
                            height: "auto",
                            borderRadius: "6px",
                            marginBottom: "12px",
                            display: "block",
                          }}
                        />
                      )}

                      {/* Full Summary Bullets */}
                      <div style={bulletListStyles}>
                        {development.fullSummary.map((bullet: string, i: number) => (
                          <Text key={i} style={bulletItemStyles}>
                            • {bullet}
                          </Text>
                        ))}
                      </div>

                      {/* Why It Matters */}
                      {development.whyItMatters && development.whyItMatters.length > 0 && (
                        <div>
                          <Text style={sectionLabelStyles}>Why It Matters</Text>
                          <div style={whyItMattersStyles}>
                            {development.whyItMatters.map(
                              (item: string, i: number) => (
                                <Text
                                  key={i}
                                  style={{
                                    fontSize: "13px",
                                    color: "#334155",
                                    margin: i > 0 ? "6px 0 0 0" : "0",
                                  }}
                                >
                                  {item}
                                </Text>
                              )
                            )}
                          </div>
                        </div>
                      )}

                      {/* Sources */}
                      {development.sources && development.sources.length > 0 && (
                        <div>
                          <Text style={sectionLabelStyles}>
                            {development.sourceCount === 1 ? "Source" : `${development.sourceCount} Sources`}
                          </Text>
                          <div style={bulletListStyles}>
                            {development.sources.map((source, i: number) => (
                              <Text
                                key={i}
                                style={{
                                  ...bulletItemStyles,
                                  margin: "4px 0",
                                }}
                              >
                                •{" "}
                                <Link
                                  href={source.url}
                                  style={footerLinkStyles}
                                >
                                  {source.publisher || source.title || "Read more"}
                                </Link>
                              </Text>
                            ))}
                          </div>
                        </div>
                      )}
                    </Section>
                  ))}

                  {/* More developments indicator */}
                  {trackerDigest.developments.length > 3 && (
                    <Text
                      style={{
                        fontSize: "12px",
                        color: "#64748b",
                        fontStyle: "italic",
                        marginTop: "12px",
                      }}
                    >
                      and {trackerDigest.developments.length - 3} more{" "}
                      {trackerDigest.developments.length - 3 === 1 ? "development" : "developments"}
                    </Text>
                  )}

                  {/* Tracker separator */}
                  {trackerIndex < digestsWithTrackers.length - 1 && (
                    <Hr
                      style={{
                        borderColor: "#e2e8f0",
                        margin: "24px 0",
                      }}
                    />
                  )}
                </Section>
              );
            })}

            {/* Call-to-Action Button */}
            <Section style={{ textAlign: "center" as const, marginTop: "24px" }}>
              <Button href={`${appUrl}/feed`} style={buttonStyles}>
                View All Your Trackers
              </Button>
            </Section>
          </Section>

          {/* Footer */}
          <Section style={footerStyles}>
            <Text style={footerTextStyles}>
              © {new Date().getFullYear()} News Aggregator. All rights reserved.
            </Text>
            {unsubscribeUrl && (
              <Text style={footerTextStyles}>
                <Link href={unsubscribeUrl} style={footerLinkStyles}>
                  Manage email preferences
                </Link>
              </Text>
            )}
            <Text style={footerTextStyles}>
              You received this email because you're a subscriber to News Aggregator
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
