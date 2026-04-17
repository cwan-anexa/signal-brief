import type { MetadataRoute } from "next";
import { getSupabaseServerClient } from "@/lib/db/client";
import { getCuratedBriefConfigs } from "@/lib/db/repositories/curated-brief-config-repository";

export const revalidate = 3600;

const BASE_URL = "https://signalbrief.com";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: BASE_URL,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: `${BASE_URL}/explore`,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/pricing`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/contact`,
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${BASE_URL}/privacy`,
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${BASE_URL}/terms`,
      changeFrequency: "monthly",
      priority: 0.3,
    },
  ];

  let dynamicPages: MetadataRoute.Sitemap = [];

  try {
    const supabase = getSupabaseServerClient();
    const trackers = await getCuratedBriefConfigs(supabase);

    dynamicPages = trackers.map((tracker) => ({
      url: `${BASE_URL}/explore/${tracker.id}`,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    }));
  } catch {
    // Silently fall back to static-only sitemap if DB is unavailable
  }

  return [...staticPages, ...dynamicPages];
}
