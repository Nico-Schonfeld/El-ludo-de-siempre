import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: getSiteUrl(),
      lastModified: "2026-12-26",
      changeFrequency: "weekly",
      priority: 1,
      images: [`${getSiteUrl()}/og.jpg`],
    },
  ];
}
