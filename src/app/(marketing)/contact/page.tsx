import { Metadata } from "next";
import { Suspense } from "react";
import { ContactForm } from "./ContactForm";

export const metadata: Metadata = {
  title: "Contact — SignalBrief",
  description:
    "Get in touch with the SignalBrief team. Questions about briefs, pricing, or partnerships.",
  openGraph: {
    title: "Contact — SignalBrief",
    description:
      "Get in touch with the SignalBrief team. Questions about briefs, pricing, or partnerships.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Contact — SignalBrief",
    description:
      "Get in touch with the SignalBrief team. Questions about briefs, pricing, or partnerships.",
  },
  alternates: {
    canonical: "https://signalbrief.com/contact",
  },
};

export default function ContactPage() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-12" data-testid="contact-loaded">
      <div className="text-sm font-medium text-muted-foreground uppercase mb-2">
        CONTACT
      </div>
      <h1 className="text-4xl font-bold text-foreground mb-4">Contact Us</h1>
      <p className="text-muted-foreground mb-8">
        Have a question about SignalBrief? We&apos;d love to hear from you.
      </p>
      <Suspense
        fallback={<div data-testid="contact-form-loading">Loading...</div>}
      >
        <ContactForm />
      </Suspense>
    </div>
  );
}
