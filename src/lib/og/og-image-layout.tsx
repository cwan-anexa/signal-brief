import { ImageResponse } from "next/og";
import React from "react";

export const OG_COLORS = {
  background: "#0f0f1a",
  foreground: "#e3e3e8",
  mutedForeground: "#8e8e9a",
  primary: "#6e7dd4",
  muted: "#27272f",
  border: "#34343e",
} as const;

export async function loadInterFont(): Promise<
  {
    name: string;
    data: ArrayBuffer;
    weight: 400 | 600 | 700;
    style: "normal";
  }[]
> {
  const [bold, semibold] = await Promise.all([
    fetch(
      "https://fonts.googleapis.com/css2?family=Inter:wght@700&display=swap",
    )
      .then((res) => res.text())
      .then((css) => {
        const url = css.match(/src: url\((.+?)\)/)?.[1];
        if (!url) throw new Error("Could not find Inter Bold font URL");
        return fetch(url).then((res) => res.arrayBuffer());
      }),
    fetch(
      "https://fonts.googleapis.com/css2?family=Inter:wght@600&display=swap",
    )
      .then((res) => res.text())
      .then((css) => {
        const url = css.match(/src: url\((.+?)\)/)?.[1];
        if (!url) throw new Error("Could not find Inter SemiBold font URL");
        return fetch(url).then((res) => res.arrayBuffer());
      }),
  ]);
  return [
    {
      name: "Inter",
      data: bold,
      weight: 700 as const,
      style: "normal" as const,
    },
    {
      name: "Inter",
      data: semibold,
      weight: 600 as const,
      style: "normal" as const,
    },
  ];
}

export function truncateTitle(title: string, maxLength = 70): string {
  if (title.length <= maxLength) return title;
  const truncated = title.slice(0, maxLength);
  const lastSpace = truncated.lastIndexOf(" ");
  if (lastSpace > maxLength * 0.5) {
    return truncated.slice(0, lastSpace) + "...";
  }
  return truncated + "...";
}

interface OGImageLayoutProps {
  title: string;
  brandName?: string;
  domain?: string;
  badges?: string[];
  accentColor?: string;
}

export function OGImageLayout({
  title,
  brandName = "SignalBrief",
  domain = "signalbrief.com",
  badges = [],
  accentColor = OG_COLORS.primary,
}: OGImageLayoutProps) {
  const displayTitle = truncateTitle(title);
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100%",
        padding: 48,
        backgroundColor: OG_COLORS.background,
        fontFamily: "Inter",
      }}
    >
      {/* Top bar */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          width: "100%",
        }}
      >
        <span
          style={{ fontSize: 20, fontWeight: 700, color: OG_COLORS.foreground }}
        >
          {brandName}
        </span>
        <span style={{ fontSize: 16, color: OG_COLORS.mutedForeground }}>
          {domain}
        </span>
      </div>
      {/* Accent line */}
      <div
        style={{
          width: "100%",
          height: 4,
          backgroundColor: accentColor,
          marginTop: 16,
        }}
      />
      {/* Title zone */}
      <div style={{ display: "flex", flex: 1, alignItems: "center" }}>
        <h1
          style={{
            fontSize: 48,
            fontWeight: 700,
            color: OG_COLORS.foreground,
            lineHeight: 1.2,
            margin: 0,
          }}
        >
          {displayTitle}
        </h1>
      </div>
      {/* Badges */}
      {badges.length > 0 && (
        <div style={{ display: "flex", gap: 12 }}>
          {badges.map((badge, i) => (
            <div
              key={i}
              style={{
                padding: "8px 16px",
                backgroundColor: OG_COLORS.muted,
                borderRadius: 8,
                border: `1px solid ${OG_COLORS.border}`,
                fontSize: 16,
                fontWeight: 600,
                color: OG_COLORS.mutedForeground,
              }}
            >
              {badge}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export async function createOGImageResponse(element: React.ReactElement) {
  const fonts = await loadInterFont();
  return new ImageResponse(element, {
    width: 1200,
    height: 630,
    fonts,
  });
}
