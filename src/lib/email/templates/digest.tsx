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
import { type DigestResponse, type KeyDevelopment } from "@/contracts/digest";

interface DigestEmailProps {
  digest: DigestResponse;
  appUrl?: string;
  unsubscribeUrl?: string;
}

/**
 * Email template for AI Intelligence Briefing digest
 * Renders top 3 stories with headlines, summaries, and call-to-action
 *
 * Design constraints:
 * - Inline styles only (email client compatibility)
 * - Single column layout (mobile-friendly)
 * - No complex CSS (all clients support basic styles)
 * - Fallback text for images
 */
export function DigestEmail({
  digest,
  appUrl = "https://news-aggregator.example.com",
  unsubscribeUrl,
}: DigestEmailProps) {
  // Get top 3 developments
  const topDevelopments = digest.developments.slice(0, 3);

  // Format generated date
  const generatedDate = new Date(digest.generatedAt).toLocaleDateString(
    "en-US",
    {
      year: "numeric",
      month: "long",
      day: "numeric",
    }
  );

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

  const developmentCardStyles = {
    backgroundColor: "#f8fafc",
    border: "1px solid #e2e8f0",
    borderRadius: "8px",
    padding: "24px",
    marginBottom: "24px",
  };

  const developmentTitleStyles = {
    fontSize: "18px",
    fontWeight: "600" as const,
    color: "#0f172a",
    margin: "0 0 12px 0",
    lineHeight: "1.4",
  };

  const bulletListStyles = {
    margin: "12px 0",
    paddingLeft: "20px",
  };

  const bulletItemStyles = {
    fontSize: "14px",
    color: "#334155",
    lineHeight: "1.6",
    margin: "6px 0",
  };

  const sectionLabelStyles = {
    fontSize: "12px",
    fontWeight: "600" as const,
    color: "#64748b",
    margin: "12px 0 6px 0",
    textTransform: "uppercase" as const,
    letterSpacing: "0.5px",
  };

  const whyItMattersStyles = {
    fontSize: "14px",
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
        <title>AI Intelligence Briefing</title>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      </Head>

      <Preview>Your personalized news briefing for {generatedDate}</Preview>

      <Body style={baseStyles}>
        <Container style={containerStyles}>
          {/* Header */}
          <Section style={headerStyles}>
            <Text style={headerTextStyles}>📰 DAILY BRIEFING</Text>
            <Text style={titleStyles}>AI Intelligence Briefing</Text>
            <Text style={subtitleStyles}>Generated on {generatedDate}</Text>
          </Section>

          {/* Main Content */}
          <Section style={contentPaddingStyles}>
            {/* Developments */}
            {topDevelopments.map((development: KeyDevelopment, index: number) => (
              <Section key={development.id} style={developmentCardStyles}>
                {/* Development Title */}
                <Text style={developmentTitleStyles}>{development.title}</Text>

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
                <Text style={sectionLabelStyles}>Why It Matters</Text>
                <div style={whyItMattersStyles}>
                  {development.whyItMatters.map((item: string, i: number) => (
                    <Text
                      key={i}
                      style={{
                        fontSize: "14px",
                        color: "#334155",
                        margin: i > 0 ? "8px 0 0 0" : "0",
                      }}
                    >
                      {item}
                    </Text>
                  ))}
                </div>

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
                            {source.publisher || "Read more"}
                          </Link>
                        </Text>
                      ))}
                    </div>
                  </div>
                )}
              </Section>
            ))}

            {/* Call-to-Action Button */}
            <Section style={{ textAlign: "center" as const }}>
              <Button
                href={`${appUrl}/feed`}
                style={buttonStyles}
              >
                View Full Brief
              </Button>
              <Text
                style={{
                  fontSize: "12px",
                  color: "#64748b",
                  marginTop: "16px",
                }}
              >
                {digest.developments.length > 3 && (
                  <>
                    and {digest.developments.length - 3} more{" "}
                    {digest.developments.length - 3 === 1 ? "development" : "developments"}
                  </>
                )}
              </Text>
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
                  Unsubscribe from this list
                </Link>
              </Text>
            )}
            <Text style={footerTextStyles}>
              {/* Topics array contains the watchFor value for enriched watches, or legacy topics array */}
              Topics: {digest.topics.join(", ")} • {digest.timeframe === "24h" ? "Last 24 hours" : digest.timeframe === "7d" ? "Last 7 days" : "Today"}
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
