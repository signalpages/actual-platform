import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
    return {
        rules: {
            userAgent: '*',
            allow: '/',
            disallow: ['/api/', '/debug'],
        },
        sitemap: 'https://www.actual.fyi/sitemap.xml',
    };
}
