import type { Metadata } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import { AnalyticsProvider } from "@/components/AnalyticsProvider";
import { PreviewToolbar } from "@/components/preview/PreviewToolbar";
import { CookieConsentBanner } from "@/components/cookie-consent-banner";
import { ThemeHydration } from "@/components/theme/ThemeHydration";
import { ThemeProvider } from "@/lib/theme/theme-context";
import { getConfiguredPalette, PALETTES } from "@/lib/theme/palettes";
import { Toaster } from "sonner";
import { JsonLd } from "@/components/seo/JsonLd";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://signalbrief.com"),
  title: "SignalBrief",
  description: "Clarity on what matters. Before the chase.",
  openGraph: {
    title: "SignalBrief",
    description: "Clarity on what matters. Before the chase.",
    type: "website",
    siteName: "SignalBrief",
  },
  twitter: {
    card: "summary_large_image",
    title: "SignalBrief",
    description: "Clarity on what matters. Before the chase.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const palette = getConfiguredPalette();
  const paletteDataAttr = PALETTES.find((p) => p.id === palette)?.dataAttr;

  return (
    <ClerkProvider>
      <html
        lang="en"
        {...(paletteDataAttr ? { "data-palette": paletteDataAttr } : {})}
      >
        <head>
          <ThemeHydration />
          <link rel="preconnect" href="https://fonts.googleapis.com" />
          <link
            rel="preconnect"
            href="https://fonts.gstatic.com"
            crossOrigin=""
          />
          <link rel="dns-prefetch" href="https://us.i.posthog.com" />
        </head>
        <body className={`${inter.variable} ${geistMono.variable} antialiased`}>
          <ThemeProvider>
            <AnalyticsProvider />
            {children}
            <CookieConsentBanner />
            <PreviewToolbar />
            <Toaster position="top-center" />
          </ThemeProvider>
          <JsonLd
            data={{
              "@context": "https://schema.org",
              "@type": "Organization",
              name: "SignalBrief",
              url: "https://signalbrief.com",
              description:
                "SignalBrief is a briefing platform for business professionals. Users describe what matters to their business and receive structured daily or weekly briefs with cited sources, impact analysis, and recommended actions. 50+ curated briefs are free to follow.",
            }}
          />
          <JsonLd
            data={{
              "@context": "https://schema.org",
              "@type": "WebSite",
              name: "SignalBrief",
              url: "https://signalbrief.com",
            }}
          />
        </body>
      </html>
    </ClerkProvider>
  );
}
