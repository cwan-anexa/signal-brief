import {
  Body,
  Container,
  Head,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from "@react-email/components";

interface ContactSubmissionEmailProps {
  name: string;
  email: string;
  company?: string;
  inquiryType: string;
  message: string;
  submittedAt?: string; // ISO timestamp, defaults to now
}

type InquiryType = "business_plan" | "general_question" | "feature_request" | "other";

const inquiryTypeLabels: Record<InquiryType, string> = {
  business_plan: "Business Plan Inquiry",
  general_question: "General Question",
  feature_request: "Feature Request",
  other: "Other",
};

/**
 * Get a readable label for the inquiry type
 */
export function getContactEmailSubject(inquiryType: string): string {
  const label = inquiryTypeLabels[inquiryType as InquiryType] || "Contact Form Submission";
  return `[SignalBrief Contact] ${label}`;
}

/**
 * Contact submission email template for internal support
 * Sends form submissions to the support team
 *
 * Design constraints:
 * - Inline styles only (email client compatibility)
 * - Simple, clean layout for support team readability
 * - Clear sender and submission details
 * - Full message body for context
 */
export function ContactSubmissionEmail({
  name,
  email,
  company,
  inquiryType,
  message,
  submittedAt = new Date().toISOString(),
}: ContactSubmissionEmailProps) {
  const formattedDate = new Date(submittedAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  const inquiryLabel = inquiryTypeLabels[inquiryType as InquiryType] || inquiryType;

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

  const titleStyles = {
    fontSize: "24px",
    fontWeight: "700" as const,
    margin: "0",
    lineHeight: "1.2",
  };

  const contentPaddingStyles = {
    padding: "32px 24px",
  };

  const sectionTitleStyles = {
    fontSize: "14px",
    fontWeight: "600" as const,
    color: "#0f172a",
    margin: "20px 0 12px 0",
    textTransform: "uppercase" as const,
    letterSpacing: "0.5px",
  };

  const detailRowStyles = {
    fontSize: "13px",
    color: "#334155",
    margin: "8px 0",
    lineHeight: "1.6",
  };

  const labelStyles = {
    fontWeight: "600" as const,
    color: "#0f172a",
  };

  const messageBoxStyles = {
    backgroundColor: "#f8fafc",
    border: "1px solid #e2e8f0",
    borderRadius: "6px",
    padding: "16px",
    marginTop: "12px",
    fontSize: "13px",
    color: "#334155",
    lineHeight: "1.6",
    whiteSpace: "pre-wrap" as const,
    wordWrap: "break-word" as const,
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

  return (
    <Html>
      <Head>
        <title>New Contact Form Submission</title>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      </Head>

      <Preview>New contact form submission from {name}</Preview>

      <Body style={baseStyles}>
        <Container style={containerStyles}>
          {/* Header */}
          <Section style={headerStyles}>
            <Text style={titleStyles}>New Contact Form Submission</Text>
          </Section>

          {/* Main Content */}
          <Section style={contentPaddingStyles}>
            {/* Sender Details Section */}
            <Section>
              <Text style={sectionTitleStyles}>Sender Details</Text>
              <Text style={detailRowStyles}>
                <span style={labelStyles}>Name:</span> {name}
              </Text>
              <Text style={detailRowStyles}>
                <span style={labelStyles}>Email:</span> {email}
              </Text>
              <Text style={detailRowStyles}>
                <span style={labelStyles}>Company:</span> {company || "Not provided"}
              </Text>
              <Text style={detailRowStyles}>
                <span style={labelStyles}>Inquiry Type:</span> {inquiryLabel}
              </Text>
              <Text style={detailRowStyles}>
                <span style={labelStyles}>Submitted:</span> {formattedDate}
              </Text>
            </Section>

            {/* Message Section */}
            <Hr
              style={{
                borderColor: "#e2e8f0",
                margin: "24px 0",
              }}
            />

            <Section>
              <Text style={sectionTitleStyles}>Message</Text>
              <Text style={messageBoxStyles}>{message}</Text>
            </Section>
          </Section>

          {/* Footer */}
          <Section style={footerStyles}>
            <Text style={footerTextStyles}>
              This email was sent from the SignalBrief contact form.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
