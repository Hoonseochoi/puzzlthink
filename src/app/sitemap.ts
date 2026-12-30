import type { MetadataRoute } from 'next';

// Metadata files are part of the Worker's start-up, not loaded per request like pages. Cloudflare refuses a deploy whose
// start-up takes over 1 s of CPU, so this file must not import content at the top: the list loads on the first request.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { sitemapEntries } = await import('@/lib/sitemapPages');
  return sitemapEntries();
}
