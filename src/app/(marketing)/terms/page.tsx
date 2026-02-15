import { LegalPageLayout } from "@/components/marketing/LegalPageLayout";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service | SignalBrief",
  description:
    "Terms of Service for SignalBrief - AI-powered intelligence briefing platform. Learn about account usage, billing, free tier, and acceptable use policies.",
  openGraph: {
    title: "Terms of Service | SignalBrief",
    description:
      "Terms of Service for SignalBrief - AI-powered intelligence briefing platform.",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Terms of Service | SignalBrief",
    description:
      "Terms of Service for SignalBrief - AI-powered intelligence briefing platform.",
  },
};

export default function TermsPage() {
  const sections = [
    {
      id: "acceptance",
      title: "Acceptance of Terms",
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            By accessing or using SignalBrief, you agree to be bound by these
            Terms of Service. If you do not agree to these terms, you may not
            use our service.
          </p>
          <p className="text-muted-foreground">
            These terms constitute a legally binding agreement between you and
            Anexa Labs AI regarding your use of SignalBrief. Your continued use
            of the service constitutes acceptance of any updates to these terms.
          </p>
          <p className="text-muted-foreground">
            If you are using SignalBrief on behalf of an organization, you
            represent that you have the authority to bind that organization to
            these terms.
          </p>
        </div>
      ),
    },
    {
      id: "description",
      title: "Description of Service",
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            SignalBrief is an AI-powered intelligence briefing platform that
            aggregates, analyzes, and delivers personalized news digests on
            topics you care about.
          </p>
          <p className="text-muted-foreground">
            The service includes features such as customizable news trackers,
            AI-generated summaries, email delivery of digests, and interactive
            Q&amp;A capabilities. We reserve the right to modify, suspend, or
            discontinue any feature at any time without notice.
          </p>
          <p className="text-muted-foreground">
            SignalBrief is provided "as is" and we make no guarantees about the
            accuracy, completeness, or timeliness of the information delivered
            through the service. Users are responsible for verifying information
            before making decisions based on it.
          </p>
        </div>
      ),
    },
    {
      id: "registration",
      title: "Account Registration",
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            To use SignalBrief, you must create an account by providing accurate
            and complete registration information. You are responsible for
            maintaining the security of your account credentials.
          </p>
          <p className="text-muted-foreground">
            You must be at least 18 years old to create an account. By
            registering, you represent that all information you provide is
            accurate, current, and complete. You agree to update your
            information as needed to maintain its accuracy.
          </p>
          <p className="text-muted-foreground">
            You are solely responsible for all activity that occurs under your
            account. You must immediately notify us of any unauthorized use of
            your account or any other security breach. We are not liable for any
            loss or damage arising from your failure to protect your account
            credentials.
          </p>
        </div>
      ),
    },
    {
      id: "billing",
      title: "Billing & Payments",
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            Paid subscriptions (Pro tier and above) are billed through Stripe,
            our payment processor. By subscribing to a paid plan, you authorize
            us to charge your payment method on a recurring basis.
          </p>
          <p className="text-muted-foreground">
            Subscription fees are charged in advance on a monthly or annual
            basis (depending on your plan). All fees are non-refundable except
            as required by law or as explicitly stated in our refund policy.
          </p>
          <p className="text-muted-foreground">
            We reserve the right to change our pricing at any time. Price
            changes will be communicated at least 30 days in advance and will
            apply to subsequent billing cycles. If you do not agree to a price
            increase, you may cancel your subscription before the new price
            takes effect.
          </p>
          <p className="text-muted-foreground">
            Failed payments may result in suspension or termination of your
            account. You are responsible for ensuring your payment information
            is current and valid.
          </p>
        </div>
      ),
    },
    {
      id: "free-tier",
      title: "Free Tier",
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            SignalBrief offers a free tier that provides access to approximately
            50 curated news trackers. Free tier users can follow and view
            digests for these trackers but cannot create custom trackers or
            receive email delivery.
          </p>
          <p className="text-muted-foreground">
            Free tier access is provided at our discretion and may be modified
            or discontinued at any time. We reserve the right to impose
            additional usage limits on free tier accounts, including but not
            limited to rate limits, feature restrictions, and data retention
            policies.
          </p>
          <p className="text-muted-foreground">
            Free tier users may not use automated tools or scripts to access the
            service. Excessive usage that impacts service performance for other
            users may result in account suspension.
          </p>
        </div>
      ),
    },
    {
      id: "acceptable-use",
      title: "Acceptable Use",
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            You agree to use SignalBrief only for lawful purposes and in
            accordance with these Terms. You are prohibited from using the
            service to:
          </p>
          <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
            <li>Violate any applicable laws or regulations</li>
            <li>
              Infringe on intellectual property rights of SignalBrief or third
              parties
            </li>
            <li>
              Transmit malicious code, viruses, or harmful software
            </li>
            <li>
              Attempt to gain unauthorized access to our systems or other users'
              accounts
            </li>
            <li>
              Interfere with or disrupt the service or servers
            </li>
            <li>
              Use the service for competitive analysis or to build a competing
              product
            </li>
            <li>
              Scrape, harvest, or collect user data without authorization
            </li>
            <li>Resell or redistribute content from the service</li>
          </ul>
          <p className="text-muted-foreground">
            We reserve the right to investigate and take appropriate action
            against anyone who violates these policies, including terminating
            accounts and reporting violations to law enforcement.
          </p>
        </div>
      ),
    },
    {
      id: "intellectual-property",
      title: "Intellectual Property",
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            SignalBrief and all its original content, features, and
            functionality are owned by Anexa Labs AI and are protected by
            international copyright, trademark, and other intellectual property
            laws.
          </p>
          <p className="text-muted-foreground">
            You are granted a limited, non-exclusive, non-transferable license
            to access and use SignalBrief for your personal or internal business
            purposes. This license does not include the right to modify, copy,
            distribute, or create derivative works based on the service.
          </p>
          <p className="text-muted-foreground">
            Content aggregated and displayed through SignalBrief remains the
            property of its original creators and publishers. We provide links
            and attributions to original sources. You are responsible for
            respecting the intellectual property rights of content creators when
            using information from digests.
          </p>
          <p className="text-muted-foreground">
            Any feedback, suggestions, or ideas you provide about SignalBrief
            may be used by us without any obligation to compensate you.
          </p>
        </div>
      ),
    },
    {
      id: "disclaimers",
      title: "Disclaimers",
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            SIGNALBRIEF IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT
            WARRANTIES OF ANY KIND, EITHER EXPRESS OR IMPLIED, INCLUDING BUT NOT
            LIMITED TO WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR
            PURPOSE, OR NON-INFRINGEMENT.
          </p>
          <p className="text-muted-foreground">
            We do not warrant that the service will be uninterrupted, secure, or
            error-free. We do not guarantee the accuracy, completeness, or
            usefulness of any information provided through the service.
          </p>
          <p className="text-muted-foreground">
            AI-generated summaries and analyses are provided for informational
            purposes only and should not be relied upon as professional advice.
            You are responsible for verifying information and consulting
            appropriate professionals before making decisions.
          </p>
          <p className="text-muted-foreground">
            We are not responsible for content from third-party sources,
            including news articles, websites, and other external content
            aggregated by the service.
          </p>
        </div>
      ),
    },
    {
      id: "limitation-of-liability",
      title: "Limitation of Liability",
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            TO THE MAXIMUM EXTENT PERMITTED BY LAW, ANEXA LABS AI SHALL NOT BE
            LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR
            PUNITIVE DAMAGES, OR ANY LOSS OF PROFITS OR REVENUES, WHETHER
            INCURRED DIRECTLY OR INDIRECTLY, OR ANY LOSS OF DATA, USE, GOODWILL,
            OR OTHER INTANGIBLE LOSSES.
          </p>
          <p className="text-muted-foreground">
            IN NO EVENT SHALL OUR TOTAL LIABILITY TO YOU FOR ALL DAMAGES EXCEED
            THE AMOUNT YOU PAID TO US IN THE TWELVE (12) MONTHS PRECEDING THE
            EVENT GIVING RISE TO LIABILITY, OR ONE HUNDRED DOLLARS ($100) IF YOU
            HAVE NOT PAID US ANYTHING.
          </p>
          <p className="text-muted-foreground">
            Some jurisdictions do not allow the exclusion or limitation of
            certain damages, so some of the above limitations may not apply to
            you.
          </p>
        </div>
      ),
    },
    {
      id: "termination",
      title: "Termination",
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            You may terminate your account at any time by contacting us or using
            the account deletion feature in your settings. Upon termination,
            your right to use SignalBrief will immediately cease.
          </p>
          <p className="text-muted-foreground">
            We reserve the right to suspend or terminate your account at any
            time, with or without notice, for any reason, including violation of
            these Terms, suspected fraudulent or illegal activity, or extended
            periods of inactivity.
          </p>
          <p className="text-muted-foreground">
            Upon termination, we may delete your account data in accordance with
            our data retention policies. Some information may be retained as
            required by law or for legitimate business purposes.
          </p>
          <p className="text-muted-foreground">
            Paid subscriptions terminated by you will not be refunded for the
            current billing period unless required by law. You will retain
            access to paid features until the end of your current billing cycle.
          </p>
        </div>
      ),
    },
    {
      id: "governing-law",
      title: "Governing Law",
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            These Terms shall be governed by and construed in accordance with
            the laws of the State of California, United States, without regard
            to its conflict of law provisions.
          </p>
          <p className="text-muted-foreground">
            Any disputes arising from these Terms or your use of SignalBrief
            shall be resolved through binding arbitration in accordance with the
            rules of the American Arbitration Association, except where
            prohibited by law.
          </p>
          <p className="text-muted-foreground">
            You agree to waive any right to a jury trial or to participate in a
            class action lawsuit. However, you may pursue claims in small claims
            court if they qualify.
          </p>
        </div>
      ),
    },
    {
      id: "changes",
      title: "Changes to Terms",
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            We reserve the right to modify these Terms at any time. We will
            provide notice of material changes by posting the updated Terms on
            this page and updating the "Last updated" date at the top.
          </p>
          <p className="text-muted-foreground">
            For significant changes, we may also notify you via email or through
            a prominent notice in the service. Your continued use of SignalBrief
            after changes take effect constitutes acceptance of the updated
            Terms.
          </p>
          <p className="text-muted-foreground">
            If you do not agree to the modified Terms, you must stop using
            SignalBrief and may terminate your account.
          </p>
        </div>
      ),
    },
    {
      id: "contact",
      title: "Contact Us",
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            If you have questions about these Terms of Service, please contact
            us at support@anexalabs.ai. We will respond to inquiries within 5
            business days.
          </p>
          <p className="text-muted-foreground">
            For legal notices or formal communications, please send written
            correspondence to:
          </p>
          <address className="text-muted-foreground not-italic">
            Anexa Labs AI
            <br />
            Attn: Legal Department
            <br />
            [Address to be provided by legal counsel]
          </address>
        </div>
      ),
    },
  ];

  return (
    <div data-testid="terms-loaded">
      <LegalPageLayout
        structuralLabel="TERMS OF SERVICE"
        title="Terms of Service"
        lastUpdated="February 15, 2026"
        effectiveDate="February 15, 2026"
        sections={sections}
        contactEmail="support@anexalabs.ai"
      />
    </div>
  );
}
