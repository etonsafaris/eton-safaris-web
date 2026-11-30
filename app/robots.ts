import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/destinations',
          '/tours',
          '/parks',
          '/accommodations',
          '/explore',
          '/safari-updates',
          '/gallery',
          '/cms-media/',
          '/api/media/',
          '/api/public/sitemap',
          '/eton-safaris-gorilla.png',
        ],
        disallow: [
          '/admin',
          '/landing',
          '/login',
          '/agents/register',
          '/agents/portal',
          '/dashboard',
          '/quote',
          '/invite',
          '/verify',
          '/payment',
          '/api/admin',
          '/api/auth',
          '/api/pesapal',
          '/icon.png',
          '/apple-icon.png',
          '/favicon.ico',
          '/icon-192.png',
        ],
      },
      {
        userAgent: 'Googlebot',
        allow: ['/', '/destinations', '/tours', '/parks', '/accommodations', '/explore', '/safari-updates', '/gallery', '/cms-media/', '/api/media/', '/api/public/sitemap'],
        disallow: ['/admin', '/login', '/dashboard', '/payment', '/invite', '/quote'],
      },
      {
        userAgent: 'Bingbot',
        allow: ['/', '/destinations', '/tours', '/parks', '/accommodations', '/explore', '/safari-updates', '/gallery', '/cms-media/', '/api/media/', '/api/public/sitemap'],
        disallow: ['/admin', '/login', '/dashboard', '/payment', '/invite', '/quote'],
      },
    ],
    sitemap: [
      'https://www.etonsafaris.com/sitemap.xml',
      'https://www.etonsafaris.com/api/public/sitemap',
      'https://www.etonsafaris.com/sitemap-core.xml',
    ],
    host: 'https://www.etonsafaris.com',
  };
}
