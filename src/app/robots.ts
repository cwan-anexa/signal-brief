import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/sign-in",
        "/sign-up",
        "/preview/",
        "/onboarding",
        "/settings",
        "/feed",
        "/briefs",
        "/brief/",
        "/watch/",
      ],
    },
    sitemap: "https://signalbrief.com/sitemap.xml",
  };
}
