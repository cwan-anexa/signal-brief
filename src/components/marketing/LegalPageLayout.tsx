import { cn } from "@/lib/utils";

interface LegalSection {
  id: string; // anchor ID (e.g., "information-we-collect")
  title: string; // section heading
  content: React.ReactNode; // section content
}

interface LegalPageLayoutProps {
  structuralLabel: string; // e.g., "PRIVACY POLICY" (uppercase label above title)
  title: string; // e.g., "Privacy Policy"
  lastUpdated: string; // e.g., "February 15, 2026"
  effectiveDate?: string; // Optional, shown for Terms
  sections: LegalSection[];
  contactEmail: string; // e.g., "support@anexalabs.ai"
  children?: React.ReactNode;
}

export function LegalPageLayout({
  structuralLabel,
  title,
  lastUpdated,
  effectiveDate,
  sections,
  contactEmail,
  children,
}: LegalPageLayoutProps) {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      {/* Structural label */}
      <div className="text-sm font-medium text-muted-foreground uppercase mb-2">
        {structuralLabel}
      </div>

      {/* Title */}
      <h1 className="text-4xl font-bold text-foreground mb-6">{title}</h1>

      {/* Date metadata */}
      <div className="text-sm text-muted-foreground mb-6 space-y-1">
        <p>Last updated: {lastUpdated}</p>
        {effectiveDate && <p>Effective: {effectiveDate}</p>}
      </div>

      {/* Disclaimer banner */}
      <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 rounded-lg p-4 mb-8">
        <p className="text-sm">
          This {title} contains placeholder content for development purposes.
          Final legal content will be provided by legal counsel before public
          launch. For questions, contact: {contactEmail}
        </p>
      </div>

      {/* Table of Contents */}
      <div className="bg-muted/30 rounded-lg p-6 mb-12">
        <h2 className="text-sm font-semibold text-foreground uppercase mb-4">
          ON THIS PAGE
        </h2>
        <nav>
          <ul className="space-y-2">
            {sections.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  {section.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      {/* Content sections */}
      {sections.map((section) => (
        <section key={section.id} className="mb-12">
          <h2
            id={section.id}
            className={cn("text-2xl font-semibold text-foreground mb-4 scroll-mt-20")}
          >
            {section.title}
          </h2>
          <div className="prose prose-gray max-w-none">{section.content}</div>
        </section>
      ))}

      {/* Contact footer */}
      <div className="mt-16 pt-8 border-t border-border">
        <p className="text-sm text-muted-foreground">
          Questions about this {title}? Contact us at{" "}
          <a
            href={`mailto:${contactEmail}`}
            className="text-foreground hover:underline"
          >
            {contactEmail}
          </a>
        </p>
      </div>

      {/* Children slot */}
      {children}
    </div>
  );
}
