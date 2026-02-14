import type { Metadata } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AnalyticsProvider } from "@/components/AnalyticsProvider";
import { PreviewToolbar } from "@/components/preview/PreviewToolbar";
import { PaletteHydration } from "@/components/theme/PaletteHydration";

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
  title: "News Aggregator",
  description: "Your personalized news aggregator with AI-powered insights",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <PaletteHydration />
      <body
        className={`${inter.variable} ${geistMono.variable} antialiased`}
      >
        <AnalyticsProvider />
        {children}
        <PreviewToolbar />
      </body>
    </html>
  );
}
