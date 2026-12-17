import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      // Friend-room pages are private, per-game links (they also carry noindex).
      // Share images under /api/ranking/ and every page's preview picture under /api/thumb/ (og:image and the JSON-LD
      // 1:1 · 4:3 · 16:9 set) stay open so link previews, search thumbnails and image search can use them.
      { userAgent: '*', allow: ['/', '/api/ranking/', '/api/thumb/'], disallow: ['/api/', '/*/room/'] },
    ],
    sitemap: 'https://www.puzzlthink.com/sitemap.xml',
    host: 'https://www.puzzlthink.com',
  };
}
