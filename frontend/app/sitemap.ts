import type { MetadataRoute } from "next";
import { fetchMovieSitemapEntries } from "@/lib/movies";

export const revalidate = 3600; // 1-hour cache alignment

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages: MetadataRoute.Sitemap = [
    { url: "https://gofact.in", lastModified: new Date(), changeFrequency: "hourly", priority: 1 },
    { url: "https://gofact.in/movies", lastModified: new Date(), changeFrequency: "hourly", priority: 0.9 },
    { url: "https://gofact.in/about", lastModified: new Date(), changeFrequency: "monthly", priority: 0.5 },
    { url: "https://gofact.in/contact", lastModified: new Date(), changeFrequency: "monthly", priority: 0.5 },
    { url: "https://gofact.in/privacy-policy", lastModified: new Date(), changeFrequency: "yearly", priority: 0.3 },
    { url: "https://gofact.in/terms-of-service", lastModified: new Date(), changeFrequency: "yearly", priority: 0.3 },
    { url: "https://gofact.in/disclaimer", lastModified: new Date(), changeFrequency: "yearly", priority: 0.3 },
  ];

  const movies = await fetchMovieSitemapEntries();
  const movieEntries: MetadataRoute.Sitemap = movies.map((m) => ({
    url: `https://gofact.in/movies/${m.slug}`,
    lastModified: new Date(m.updatedAt),
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  return [...staticPages, ...movieEntries];
}
