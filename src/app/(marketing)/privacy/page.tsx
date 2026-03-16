import { LegalPageLayout } from "@/components/marketing/LegalPageLayout";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | SignalBrief",
  description:
    "Learn how SignalBrief collects, uses, and protects your personal information. Updated February 15, 2026.",
  openGraph: {
    title: "Privacy Policy | SignalBrief",
    description:
      "Learn how SignalBrief collects, uses, and protects your personal information.",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Privacy Policy | SignalBrief",
    description:
      "Learn how SignalBrief collects, uses, and protects your personal information.",
  },
};

export default function PrivacyPage() {
  const sections = [
    {
      id: "information-we-collect",
      title: "Information We Collect",
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground font-medium">
            We collect information you provide directly, technical data from
            your device, and usage analytics to improve our service.
          </p>
          <p className="text-muted-foreground">
            Account Information: When you create an account, we collect your
            email address and authentication credentials via Supabase Auth. We
            do not store passwords directly; authentication is handled securely
            by our third-party provider.
          </p>
          <p className="text-muted-foreground">
            Usage Data: We automatically collect technical information including
            IP address, browser type, device identifiers, and interaction data
            through PostHog analytics. This helps us understand feature
            adoption, diagnose technical issues via Sentry error tracking, and
            improve the product experience.
          </p>
          <p className="text-muted-foreground">
            Payment Information: If you subscribe to a paid plan, Stripe
            processes your payment details. We do not store full credit card
            numbers; we only retain the last 4 digits and expiration date for
            display purposes. All payment processing is PCI DSS compliant.
          </p>
        </div>
      ),
    },
    {
      id: "how-we-use",
      title: "How We Use Your Information",
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground font-medium">
            We use your data to provide the service, process payments, send
            transactional emails, and improve product quality.
          </p>
          <p className="text-muted-foreground">
            Service Delivery: Your email and tracker preferences are used to
            generate personalized news digests. For Pro users with email
            delivery enabled, we send daily bundled emails via Resend containing
            all active tracker digests (scheduled at 7 AM in your timezone).
          </p>
          <p className="text-muted-foreground">
            Product Improvement: Anonymized usage analytics help us identify
            popular features, measure engagement, and prioritize development
            efforts. We track events like digest generation, share link
            creation, and onboarding completion—but never capture personal
            identifiable information (PII) such as names or free-form text in
            analytics payloads.
          </p>
          <p className="text-muted-foreground">
            Communications: We send transactional emails (account verification,
            password resets, subscription confirmations) and, if you opt in,
            occasional product updates. You can unsubscribe from marketing
            emails at any time via the link in each message.
          </p>
        </div>
      ),
    },
    {
      id: "data-sharing",
      title: "Data Sharing & Third Parties",
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground font-medium">
            We do not sell your data. We share information only with essential
            service providers under strict data protection agreements.
          </p>
          <p className="text-muted-foreground">
            Third-Party Services: To operate SignalBrief, we rely on trusted
            partners: Supabase (database and authentication), Stripe (payment
            processing), PostHog (privacy-first analytics), Sentry (error
            monitoring), and Resend (transactional emails). Each provider is
            contractually required to protect your data and use it solely for
            the services they provide to us.
          </p>
          <p className="text-muted-foreground">
            Legal Obligations: We may disclose your information if required by
            law, court order, or governmental request, or to protect our rights,
            property, or safety. We will notify you of such requests unless
            prohibited by law.
          </p>
          <p className="text-muted-foreground">
            Business Transfers: In the event of a merger, acquisition, or asset
            sale, your information may be transferred to the new entity. We will
            notify you via email and update this Privacy Policy before any
            transfer takes effect.
          </p>
        </div>
      ),
    },
    {
      id: "data-retention",
      title: "Data Retention",
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground font-medium">
            We retain your data only as long as necessary to provide the
            service, comply with legal obligations, and resolve disputes.
          </p>
          <p className="text-muted-foreground">
            Active Accounts: While your account is active, we retain your
            profile data, tracker configurations, digest history, and usage
            analytics. Digests older than 90 days may be archived or deleted to
            optimize storage costs.
          </p>
          <p className="text-muted-foreground">
            Deleted Accounts: When you delete your account, we immediately
            anonymize or delete your personal information within 30 days. Backup
            copies in disaster recovery systems may persist for up to 90 days
            before permanent deletion. Aggregated analytics data (stripped of
            identifiers) may be retained indefinitely for statistical purposes.
          </p>
          <p className="text-muted-foreground">
            Legal Holds: If your data is subject to ongoing legal proceedings,
            we may retain it beyond the standard retention period until the
            matter is resolved.
          </p>
        </div>
      ),
    },
    {
      id: "your-rights",
      title: "Your Rights",
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground font-medium">
            You have the right to access, correct, delete, and export your data,
            as well as opt out of certain data collection practices.
          </p>
          <p className="text-muted-foreground">
            Access & Portability: You can view and export your tracker
            configurations, digest history, and account settings at any time via
            your account dashboard. For a complete data export, contact us at
            support@anexalabs.ai and we will provide a machine-readable file
            within 30 days.
          </p>
          <p className="text-muted-foreground">
            Correction & Deletion: You can update your email address and
            preferences directly in the app. To delete your account, visit
            Account Settings and select &quot;Delete Account.&quot; This action
            is irreversible and will permanently erase your data after the
            retention period.
          </p>
          <p className="text-muted-foreground">
            Opt-Out Rights: You can disable analytics tracking by enabling
            &quot;Do Not Track&quot; in your browser (we respect DNT signals).
            For email delivery, Pro users can toggle email delivery on/off in
            Account Settings. Marketing emails include an unsubscribe link in
            every message.
          </p>
        </div>
      ),
    },
    {
      id: "cookies",
      title: "Cookies & Tracking",
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground font-medium">
            We use cookies and similar technologies for authentication, user
            preferences, and analytics.
          </p>
          <p className="text-muted-foreground">
            Essential Cookies: Required for core functionality, including
            session authentication (Supabase tokens), CSRF protection, and
            logged-in state persistence. These cannot be disabled without
            breaking the service.
          </p>
          <p className="text-muted-foreground">
            Analytics Cookies: PostHog sets cookies to track session duration,
            page views, and feature interactions. These are first-party cookies
            (no third-party advertising networks) and are used solely for
            product improvement. We do not track users across other websites.
          </p>
          <p className="text-muted-foreground">
            Local Storage: We store user preferences (locale, timeframe, tracker
            configurations) in browser localStorage. This data never leaves your
            device unless you explicitly sync it by logging in.
          </p>
        </div>
      ),
    },
    {
      id: "security",
      title: "Security",
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground font-medium">
            We implement industry-standard security measures to protect your
            data from unauthorized access, disclosure, or destruction.
          </p>
          <p className="text-muted-foreground">
            Technical Safeguards: All data is encrypted in transit via TLS 1.3
            and at rest using AES-256 encryption. Our database (Supabase)
            enforces Row Level Security (RLS) policies to ensure users can only
            access their own data. Authentication tokens are short-lived and
            automatically rotated.
          </p>
          <p className="text-muted-foreground">
            Operational Safeguards: We conduct regular security audits,
            penetration testing, and vulnerability scans. Access to production
            systems is restricted to authorized personnel with multi-factor
            authentication (MFA) required. All code changes undergo peer review
            before deployment.
          </p>
          <p className="text-muted-foreground">
            Incident Response: In the event of a data breach, we will notify
            affected users within 72 hours via email and provide guidance on
            protective measures. We maintain an incident response plan and
            conduct annual tabletop exercises.
          </p>
        </div>
      ),
    },
    {
      id: "changes",
      title: "Changes to This Policy",
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground font-medium">
            We may update this Privacy Policy to reflect changes in our
            practices, legal requirements, or service features.
          </p>
          <p className="text-muted-foreground">
            Notification: Material changes will be announced via email to all
            registered users at least 30 days before taking effect. We will also
            display a prominent notice on the website and update the &quot;Last
            Updated&quot; date at the top of this page.
          </p>
          <p className="text-muted-foreground">
            Version History: Previous versions of this Privacy Policy are
            archived and available upon request. You can contact
            support@anexalabs.ai to review historical policies.
          </p>
          <p className="text-muted-foreground">
            Continued Use: By continuing to use SignalBrief after a policy
            update, you acknowledge and accept the revised terms. If you
            disagree with changes, you may delete your account before the
            effective date.
          </p>
        </div>
      ),
    },
    {
      id: "contact",
      title: "Contact Us",
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground font-medium">
            For privacy-related questions, data requests, or concerns, please
            contact our privacy team.
          </p>
          <p className="text-muted-foreground">
            Email: support@anexalabs.ai
            <br />
            Subject Line: Include &quot;Privacy Request&quot; for expedited
            handling
            <br />
            Response Time: We aim to respond within 5 business days
          </p>
          <p className="text-muted-foreground">
            EU/UK Residents: If you are located in the European Union or United
            Kingdom, you have additional rights under GDPR, including the right
            to lodge a complaint with your local data protection authority. We
            will cooperate fully with any regulatory inquiries.
          </p>
          <p className="text-muted-foreground">
            California Residents: Under the California Consumer Privacy Act
            (CCPA), you have the right to know what personal information we
            collect, delete your information, and opt out of data sales (we do
            not sell personal data). Contact us using the email above to
            exercise these rights.
          </p>
        </div>
      ),
    },
  ];

  return (
    <div data-testid="privacy-loaded">
      <LegalPageLayout
        structuralLabel="PRIVACY POLICY"
        title="Privacy Policy"
        lastUpdated="February 15, 2026"
        contactEmail="support@anexalabs.ai"
        sections={sections}
      />
    </div>
  );
}
