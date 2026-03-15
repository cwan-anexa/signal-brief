import type { Metadata } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import { AnalyticsProvider } from "@/components/AnalyticsProvider";
import { PreviewToolbar } from "@/components/preview/PreviewToolbar";
import { CookieConsentBanner } from "@/components/cookie-consent-banner";
import { ThemeHydration } from "@/components/theme/ThemeHydration";
import { ThemeProvider } from "@/lib/theme/theme-context";
import { Toaster } from "sonner";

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
  title: "SignalBrief",
  description: "Clarity on what matters. Before the chase.",
  openGraph: {
    title: "SignalBrief",
    description: "Clarity on what matters. Before the chase.",
    type: "website",
    siteName: "SignalBrief",
  },
  twitter: {
    card: "summary",
    title: "SignalBrief",
    description: "Clarity on what matters. Before the chase.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html lang="en">
        <head>
          <ThemeHydration />
        </head>
        <body className={`${inter.variable} ${geistMono.variable} antialiased`}>
          <ThemeProvider>
            <AnalyticsProvider />
            {children}
            <CookieConsentBanner />
            <PreviewToolbar />
            <Toaster position="top-center" />
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
