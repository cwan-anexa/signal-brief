import { LegalPageLayout } from "@/components/marketing/LegalPageLayout";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | SignalBrief",
  description:
    "Learn how SignalBrief collects, uses, and protects your personal information. Updated March 16, 2026.",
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
      id: "introduction",
      title: "Introduction",
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            Anexa AI (&quot;Company&quot; &quot;we,&quot; &quot;us,&quot; or
            &quot;our&quot;), operates SignalBrief (&quot;the Platform&quot;), a
            service that uses artificial intelligence to provide users with
            AI-generated summaries of aggregated, publicly sourced industry
            data, benchmarks, trends and market information.
          </p>
          <p className="text-muted-foreground">
            This Privacy Policy describes how we access, collect, store, use,
            protect and disclose personal information in connection with our
            services (&quot;Services&quot;). It applies to all customers of the
            Platform (&quot;Customers&quot;) and their authorized users
            (&quot;Authorized Users&quot;). This includes but is not limited to
            the following user actions:
          </p>
          <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
            <li>
              Visiting our website at signalbrief.anexalabs.ai or any website of
              ours that links to this Privacy Policy
            </li>
            <li>Using the SignalBrief Platform</li>
            <li>
              Engaging with us in other related ways, including any marketing or
              events
            </li>
          </ul>
          <p className="text-muted-foreground">
            The SignalBrief Platform is a query-based service that enables users
            to create monitoring queries, automatically retrieves relevant
            updates from online sources, and provides summarized briefing
            outputs describing changes, relevance, and suggested next actions.
            The Platform is not designed to receive, process, or store personal
            information, proprietary business data, or other sensitive
            information inputs. Users are expressly directed not to include such
            information in their queries. This is addressed further in our Terms
            of Service.
          </p>
          <p className="text-muted-foreground">
            Questions or concerns? Reading this Privacy Policy will help you
            understand your privacy rights and choices. We are responsible for
            making decisions about how your personal information is processed.
            If you do not agree with our policies and practices, please do not
            use our Services. If you still have any questions or concerns,
            please contact us at{" "}
            <a
              href="mailto:privacy@signalbrief.anexalabs.ai"
              className="text-foreground hover:underline"
            >
              privacy@signalbrief.anexalabs.ai
            </a>
          </p>
          <p className="text-muted-foreground">
            <strong>How do you exercise your rights?</strong> The easiest way to
            exercise your rights is by visiting
            signalbrief.anexalabs.ai/settings, or by contacting us. We will
            consider and act upon any request in accordance with applicable data
            protection laws.
          </p>
        </div>
      ),
    },
    {
      id: "information-we-collect",
      title: "1. Information We Collect",
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground font-medium">
            Personal Information You Disclose to Us
          </p>
          <p className="text-muted-foreground">
            We collect personal information that you voluntarily provide to us
            when you register to use the Services, express an interest in
            obtaining information about us or our products and Services, when
            you participate in activities on the Services, or otherwise when you
            contact us. We collect personal information only as necessary to
            operate, maintain, and improve the Platform.
          </p>
          <p className="text-muted-foreground">
            <strong>Personal Information Provided by You.</strong> The personal
            information that we collect depends on the context of your
            interactions with us and the Services, the choices you make, and the
            products and features you use. The personal information we collect
            may include the following:
          </p>
          <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
            <li>Names</li>
            <li>Email addresses</li>
            <li>Job titles</li>
            <li>Contact preferences</li>
            <li>Usernames</li>
            <li>Passwords</li>
          </ul>
          <p className="text-muted-foreground">
            <strong>Payment Data.</strong> We may collect data necessary to
            process your payment if you choose to make purchases, such as your
            payment instrument number, and the security code associated with
            your payment instrument. All payment data is handled and stored by
            Stripe.
          </p>
          <p className="text-muted-foreground">
            <strong>Third-Party Login Data.</strong> We may provide you with the
            option to register with us using your existing social media account
            details, like your Google, Microsoft, or other social media account.
            If you choose to register in this way, we will collect certain
            profile information about you from the third-party provider, as
            described in the section called &quot;Third-Party Logins&quot;
            below.
          </p>
          <p className="text-muted-foreground">
            All personal information that you provide to us must be true,
            complete, and accurate, and you must notify us of any changes to
            such personal information.
          </p>
          <p className="text-muted-foreground font-medium">
            Usage and Behavioral Data
          </p>
          <p className="text-muted-foreground">
            We automatically collect certain information when you visit, use, or
            navigate the Services. This information may include device and usage
            information, such as your IP address, browser and device
            characteristics, operating system, language preferences, referring
            URLs, device name, country, location, information about how and when
            you use our Services, and other technical information. This
            information is used for security, operation, and improvement of our
            Services.
          </p>
          <p className="text-muted-foreground">
            The information we collect includes:
          </p>
          <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
            <li>
              <strong>Log and Usage Data.</strong> Log and usage data is
              service-related, diagnostic, usage, and performance information
              our servers automatically collect when you access or use our
              Services and which we record in log files. Depending on how you
              interact with us, this log data may include your IP address,
              device information, browser type, and settings and information
              about your activity in the Services (such as the date/time stamps
              associated with your usage, pages and files viewed, searches, and
              other actions you take such as which features you use), device
              event information (such as system activity, error reports
              (sometimes called &quot;crash dumps&quot;), and hardware
              settings).
            </li>
            <li>
              <strong>Device Data.</strong> We collect device data such as
              information about your computer, phone, tablet, or other device
              you use to access the Services. Depending on the device used, this
              device data may include information such as your IP address (or
              proxy server), device and application identification numbers,
              location, browser type, hardware model, Internet service provider
              and/or mobile carrier, operating system, and system configuration
              information.
            </li>
            <li>
              <strong>Location Data.</strong> We collect location data such as
              information about your device&apos;s location, which can be either
              precise or imprecise. How much information we collect depends on
              the type and settings of the device you use to access the
              Services. For example, we may use GPS and other technologies to
              collect geolocation data that tells us your current location
              (based on your IP address). You can opt out of allowing us to
              collect this information either by refusing access to the
              information or by disabling your Location setting on your device.
              However, if you choose to opt out, you may not be able to use
              certain aspects of the Services.
            </li>
            <li>
              <strong>Preference Data.</strong> We collect user preference data
              that contributes to the personalization of summaries and insight
              generation.
            </li>
          </ul>
          <p className="text-muted-foreground">
            This usage data is not anonymous. We use PostHog, a product
            analytics service, to collect and analyze user behaviour at the
            individual Authorized User level. PostHog uses cookies and similar
            tracking technologies to associate usage activity with specific
            identified users across sessions. This means we collect a record of
            individual user interactions with the Platform. This data is used
            for platform improvement, feature development, support, and security
            purposes. Further detail on PostHog&apos;s role and data practices
            is provided at Section 10.
          </p>
        </div>
      ),
    },
    {
      id: "how-we-process",
      title: "2. How We Process Your Information",
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            We process your personal information for a variety of reasons,
            depending on how you interact with our Services, including:
          </p>
          <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
            <li>
              <strong>To facilitate account creation and authentication</strong>{" "}
              and otherwise manage user accounts. We may process your
              information so you can create and log in to your account, as well
              as keep your account in working order.
            </li>
            <li>
              <strong>
                To deliver and facilitate delivery of services to the user.
              </strong>{" "}
              We may process your information to provide you with the requested
              service.
            </li>
            <li>
              <strong>
                To respond to user inquiries/offer support to users.
              </strong>{" "}
              We may process your information to respond to your inquiries and
              solve any potential issues you might have with the requested
              service.
            </li>
            <li>
              <strong>To request feedback.</strong> We may process your
              information when necessary to request feedback and to contact you
              about your use of our Services.
            </li>
            <li>
              <strong>
                To send you marketing and promotional communications.
              </strong>{" "}
              We may process the personal information you send to us for our
              marketing purposes, if this is in accordance with your marketing
              preferences. You can opt out of our marketing emails at any time.
              For more information, see &quot;Your Privacy Rights&quot; below.
            </li>
            <li>
              <strong>To protect our Services.</strong> We may process your
              information as part of our efforts to keep our Services safe and
              secure, including fraud monitoring and prevention.
            </li>
            <li>
              <strong>
                To evaluate and improve our Services, products, marketing, and
                your experience.
              </strong>{" "}
              We may process your information when we believe it is necessary to
              identify usage trends, determine the effectiveness of our
              promotional campaigns, and to evaluate and improve our Services,
              products, marketing, and your experience.
            </li>
            <li>
              <strong>To identify usage trends.</strong> We may process
              information about how you use our Services to better understand
              how they are being used so we can improve them.
            </li>
            <li>
              <strong>
                To determine the effectiveness of our marketing and promotional
                campaigns.
              </strong>{" "}
              We may process your information to better understand how to
              provide marketing and promotional campaigns that are most relevant
              to you.
            </li>
            <li>
              <strong>To comply with our legal obligations.</strong> We may
              process your information to comply with our legal obligations,
              respond to legal requests, and exercise, establish, or defend our
              legal rights.
            </li>
            <li>
              <strong>
                To analyze individual and aggregate use behaviour through
                PostHog
              </strong>{" "}
              to understand how the platform is used, identify usability issues,
              prioritize feature development, and improve user experience.
            </li>
          </ul>
        </div>
      ),
    },
    {
      id: "disclosure-sharing",
      title: "3. Disclosure and Sharing of Personal Information",
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            We disclose personal information only as described in this Policy.
          </p>
          <p className="text-muted-foreground">
            <strong>Legal Requirements.</strong> We may disclose personal
            information if required to do so by law, court order, or government
            authority, or if we believe in good faith that such disclosure is
            necessary to comply with applicable law, protect the right or safety
            of any person, prevent fraud or abuse, or enforce our Terms of Use.
          </p>
          <p className="text-muted-foreground">
            <strong>Business Transfers.</strong> In the event of a merger,
            acquisition, reorganization, or sale of all or a portion of our
            business or assets, personal information may be transferred to the
            acquiring entity, subject to applicable privacy law requirements and
            the terms of this Policy.
          </p>
          <p className="text-muted-foreground">
            <strong>Service Providers and Subprocessors.</strong> We may
            disclose your personal information with our service providers
            pursuant to a written contract between us and each service provider.
            We share personal information with third-party service providers
            that assist us in operating our Platform and Services. These
            currently include:
          </p>
          <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
            <li>
              <strong>AI service providers.</strong> OpenAI, Anthropic, and
              Google Cloud AI (query processing).
            </li>
            <li>
              <strong>PostHog.</strong> Product analytics and user behaviour
              tracking.
            </li>
            <li>
              <strong>Third-party identity providers.</strong> Google,
              Microsoft, LinkedIn, or other providers selected by the Customer
              for authentication purposes, who receive authentication signals
              when Authorized Users log in.
            </li>
            <li>Cloud hosting and infrastructure providers.</li>
            <li>Payment processor.</li>
            <li>Other security and operational service providers.</li>
          </ul>
        </div>
      ),
    },
    {
      id: "ai-products",
      title: "4. Artificial Intelligence-Based Products",
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            As part of our Services, we offer products, features, or tools
            powered by artificial intelligence, machine learning, or similar
            technologies (collectively, &quot;AI Products&quot;). Our AI
            Products are designed to provide users with AI insights. These tools
            are designed to enhance your experience and provide you with
            innovative solutions. The terms in this Privacy Policy govern your
            use of the AI Products within our Services.
          </p>
          <p className="text-muted-foreground">
            <strong>Use of AI Technologies.</strong> We provide the AI Products
            through third-party service providers (&quot;AI Service
            Providers&quot;), including OpenAI, Anthropic, and Google Cloud AI.
            As outlined in this Policy, your input, output, and personal
            information will be shared with and processed by these AI Service
            Providers to enable your use of our AI Products.
          </p>
          <p className="text-muted-foreground">
            <strong>How We Process Your Data Using AI.</strong> All personal
            information processed using our AI Products is handled in line with
            our Privacy Policy and our agreement with third parties. This
            ensures high security and safeguards your personal information
            throughout the process, giving you peace of mind about your
            data&apos;s safety.
          </p>
        </div>
      ),
    },
    {
      id: "third-party-logins",
      title: "5. Third-Party Logins",
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            Our Services offer you the ability to register and log in using your
            third-party account details. Where you choose to do this, we will
            receive certain profile information about you from your third-party
            provider. The profile information we receive may vary depending on
            the provider concerned but will often include your name and email
            address.
          </p>
          <p className="text-muted-foreground">
            We will use the information we receive only for the purposes that
            are described in this Privacy Policy or that are otherwise made
            clear to you on the relevant Services.
          </p>
          <p className="text-muted-foreground">
            Third-party providers may have access to your personal information
            including user identity, the name of the application a user has
            logged into, the exact timestamp of the login, the user&apos;s IP
            address, and device information. Please note that we do not control,
            and are not responsible for, other uses of your personal information
            by your third-party social media provider. We recommend that you
            review their privacy notice to understand how they collect, use, and
            share your personal information, and how you can set your privacy
            preferences on their sites and apps.
          </p>
        </div>
      ),
    },
    {
      id: "information-retention",
      title: "6. Information Retention",
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            We retain personal information for as long as it is necessary for
            the purposes set out in this Policy or as required by applicable
            law. We will delete personal information upon a user&apos;s written
            request, subject to our obligation under applicable law and our
            legitimate interest in retaining records for security, fraud
            prevention, and legal compliance purposes.
          </p>
          <p className="text-muted-foreground">
            When we have no ongoing legitimate business need to process your
            personal information, we will either delete or anonymize such
            information, or, if this is not possible (for example, because your
            personal information has been stored in backup archives), then we
            will securely store your personal information and isolate it from
            any further processing until deletion is possible.
          </p>
        </div>
      ),
    },
    {
      id: "information-safety",
      title: "7. How We Keep Your Information Safe",
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            We have implemented appropriate and reasonable technical and
            organizational security measures designed to protect the security of
            any personal information. However, despite our safeguards and
            efforts to secure your information, no electronic transmission over
            the Internet or information storage technology is entirely
            impenetrable. We cannot promise or guarantee that hackers,
            cybercriminals, or other unauthorized third parties will not be able
            to defeat our security and improperly collect, access, steal, or
            modify your information. We are not responsible for unauthorized
            access resulting from circumstances beyond our reasonable control.
          </p>
          <p className="text-muted-foreground">
            Although we will do our best to protect your personal information,
            transmission of personal information to and from our Services is at
            your own risk. You should only access the Services within a secure
            environment. Users are responsible for maintaining the security of
            their account credentials and must promptly notify us of any
            suspected unauthorized access to their accounts.
          </p>
        </div>
      ),
    },
    {
      id: "minors",
      title: "8. No Information Collected from Minors",
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            We do not knowingly collect, solicit data from, or market to
            children under 18 years of age or the equivalent age of majority as
            specified by law in your jurisdiction, nor do we knowingly sell such
            personal information. By using our Services, you represent that you
            are at least 18 or the equivalent age as specified by law in your
            jurisdiction. If we learn that personal information from any users
            less than 18 years of age or the equivalent age as specified by law
            in your jurisdiction has been collected, we will deactivate the
            account and take reasonable measures to promptly delete such data
            from our records. If users become aware of any data we may have
            collected from children under age 18 or the equivalent age as
            specified by law in their jurisdiction, they must promptly contact
            us at{" "}
            <a
              href="mailto:privacy@signalbrief.anexalabs.ai"
              className="text-foreground hover:underline"
            >
              privacy@signalbrief.anexalabs.ai
            </a>
          </p>
        </div>
      ),
    },
    {
      id: "your-rights",
      title: "9. Your Privacy Rights",
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            Depending on where you live you may have certain rights under
            applicable data protection laws. These may include the following:
          </p>
          <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
            <li>
              <strong>Right of Access.</strong> You may request access and
              obtain a copy of the personal information we hold about you,
              including use and disclosure information.
            </li>
            <li>
              <strong>Right of Correction.</strong> You may request
              rectification or erasure of your personal information.
            </li>
            <li>
              <strong>Right to Restrict Processing.</strong> You may restrict
              how we process your personal information.
            </li>
            <li>
              <strong>Right of Data Portability.</strong> Users subject to
              Quebec Law 25 may request to have their personal information
              transferred to a third-party.
            </li>
            <li>
              <strong>Right of Automated Decision-Making Information.</strong>{" "}
              If a decision that produces legal or similarly significant effects
              is made solely by automated means, we will inform you, explain the
              main factors, and offer a simple way to request review.
            </li>
            <li>
              <strong>CCPA Rights.</strong> Users based in California may have
              the right to know what personal information has been collected, to
              request deletion, and to opt out of the sale or sharing of
              personal information.
            </li>
            <li>
              <strong>Withdrawing Your Consent.</strong> If we are relying on
              your consent to process your personal information, which may be
              express and/or implied consent depending on the applicable law,
              you have the right to withdraw your consent at any time. Please
              note that this will not affect the lawfulness of the processing
              before its withdrawal.
            </li>
          </ul>
          <p className="text-muted-foreground">
            We will consider and act upon any request in accordance with
            applicable data protection laws.
          </p>
          <p className="text-muted-foreground">
            Upon your request to terminate your account, we will deactivate or
            delete your account and information from our active databases.
            However, we may retain some information in our files to assist with
            any investigations, enforce our legal terms and/or comply with
            applicable legal requirements.
          </p>
          <p className="text-muted-foreground">
            If you have questions or comments about your privacy rights, you may
            email us at{" "}
            <a
              href="mailto:privacy@signalbrief.anexalabs.ai"
              className="text-foreground hover:underline"
            >
              privacy@signalbrief.anexalabs.ai
            </a>
          </p>
        </div>
      ),
    },
    {
      id: "cookies",
      title: "10. Cookies, Tracking Technologies, and Analytics",
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            We use cookies and similar tracking technologies to operate the
            Platform and to collect detailed analytics about how Authorized
            Users interact with it. This section explains the types of
            technologies used, their purposes, and your options for managing
            them.
          </p>
          <p className="text-muted-foreground font-medium">
            Types of Cookies We Use:
          </p>
          <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
            <li>
              <strong>Strictly Necessary Cookies</strong> are required for the
              Platform to function and cannot be disabled without affecting core
              functionality.
            </li>
            <li>
              <strong>Functional Cookies</strong> remember user preferences and
              settings to improve the experience on the Platform.
            </li>
            <li>
              <strong>Analytics Cookies</strong> are used to collect detailed
              information about how Authorized Users interact with the Platform.
            </li>
          </ul>
          <p className="text-muted-foreground font-medium">
            PostHog Analytics — Identifiable Usage Tracking
          </p>
          <p className="text-muted-foreground">
            We use PostHog, a product analytics service provided by PostHog
            Inc., to track and analyze individual user behaviour on the
            Platform. PostHog is not an anonymized analytics tool. PostHog
            operates by placing cookies in the Authorized User&apos;s browser
            that allow it to:
          </p>
          <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
            <li>
              Identify and maintain a record of the specific Authorized User
              associated with the interaction and their behaviour.
            </li>
            <li>
              Track user activity across sessions on the Platform and associate
              this with the user&apos;s identity.
            </li>
          </ul>
          <p className="text-muted-foreground font-medium">
            Managing Preferences
          </p>
          <p className="text-muted-foreground">
            With the exception of strictly necessary cookies, Authorized Users
            may decline or withdraw consent to cookies and analytics tracking at
            any time through:
          </p>
          <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
            <li>
              The cookie preference center accessible through the Platform
              settings
            </li>
            <li>Browser-level cookie and analytics controls</li>
            <li>Browser extensions or privacy tools</li>
          </ul>
          <p className="text-muted-foreground">
            Changes to cookie and analytics preferences take effect on a
            go-forward basis. Opting out of non-essential cookies does not
            affect data already collected prior to the opt out.
          </p>
        </div>
      ),
    },
    {
      id: "do-not-track",
      title: "11. Controls for Do-Not-Track Features",
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            California law requires us to let you know how we respond to web
            browser DNT signals. Because there currently is not an industry or
            legal standard for recognizing or honoring DNT signals, we do not
            respond to them at this time.
          </p>
        </div>
      ),
    },
    {
      id: "no-solicitation",
      title: "12. No Solicitation of Personal or Sensitive Information",
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            Our Services are designed to receive queries requesting aggregated,
            publicly sourced data. They are not designed or intended to receive
            personal information, business data, or any other sensitive or
            proprietary information as inputs.
          </p>
          <p className="text-muted-foreground">
            Users are expressly directed not to include in any query: their own
            or others&apos; personal information, any proprietary or
            confidential business information, or any other information subject
            to confidentiality obligations, professional privilege, or
            regulatory restrictions.
          </p>
        </div>
      ),
    },
    {
      id: "updates",
      title: "13. Updates to This Policy",
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            We may update this Privacy Policy from time to time. The updated
            version will be indicated by an updated &quot;Revised&quot; date at
            the top of this Privacy Policy. If we make material changes to this
            Privacy Policy, we may notify you either by prominently posting a
            notice of such changes or by sending you a notification. Your
            continued use of our Services following notice of any changes
            constitutes your acceptance of the revised Policy. We encourage you
            to review this Privacy Policy frequently to be informed of how we
            are protecting your information.
          </p>
        </div>
      ),
    },
    {
      id: "contact",
      title: "14. Contact Us About This Policy",
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            For any questions, concerns, or requests relating to this Policy or
            your personal information, please contact our designated Privacy
            Officer:
          </p>
          <p className="text-muted-foreground">
            <a
              href="mailto:privacy@signalbrief.anexalabs.ai"
              className="text-foreground hover:underline"
            >
              privacy@signalbrief.anexalabs.ai
            </a>
          </p>
          <p className="text-muted-foreground">
            We will respond to all inquiries within a reasonable time and in
            accordance with applicable law. If you are not satisfied with our
            response, you have the right to lodge a complaint with your local
            data authority.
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
        lastUpdated="March 16, 2026"
        contactEmail="privacy@signalbrief.anexalabs.ai"
        sections={sections}
      />
    </div>
  );
}
