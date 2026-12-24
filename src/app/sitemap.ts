import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { WORK_PROJECTS } from "@/data/studio";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = siteConfig.url;

  const workRoutes: MetadataRoute.Sitemap = WORK_PROJECTS.map((project) => ({
    url: `${baseUrl}/work/${project.slug}`,
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  return [
    {
      url: baseUrl,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    ...workRoutes,
  ];
}
