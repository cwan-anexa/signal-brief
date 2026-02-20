import type { Metadata } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import { AnalyticsProvider } from "@/components/AnalyticsProvider";
import { PreviewToolbar } from "@/components/preview/PreviewToolbar";
import { CookieConsentBanner } from "@/components/cookie-consent-banner";
import { ThemeHydration } from "@/components/theme/ThemeHydration";
import { ThemeProvider } from "@/lib/theme/theme-context";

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
  description: "Clarity before your morning meeting. Track what matters with Decision-First Intelligence.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html lang="en" suppressHydrationWarning>
        <head>
          <ThemeHydration />
        </head>
        <body
          className={`${inter.variable} ${geistMono.variable} antialiased`}
        >
          <ThemeProvider>
            <AnalyticsProvider />
            {children}
            <CookieConsentBanner />
            <PreviewToolbar />
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
