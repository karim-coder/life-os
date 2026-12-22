import type { MetadataRoute } from "next";
import { FEATURES } from "@/lib/features";
import { siteConfig } from "@/lib/seo";

// Change this when the public pages change. A date that moves by itself is ignored by search engines.
const UPDATED = "2026-12-23";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", ...FEATURES.map((f) => `/features/${f.slug}`)].map((path) => ({ url: `${siteConfig.url}${path || "/"}`, lastModified: UPDATED }));
}
