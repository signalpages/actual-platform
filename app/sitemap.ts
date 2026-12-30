import { MetadataRoute } from 'next';
import { createClient } from '@supabase/supabase-js';

export const revalidate = 3600;

const CURATED_COMPARISONS = [
    'bluetti-eb70s-vs-ecoflow-river-2-pro',
    'jackery-explorer-1000-pro-vs-bluetti-eb70s',
    'jackery-explorer-1000-pro-vs-ecoflow-river-2-pro',
    'bluetti-ac200max-vs-ecoflow-delta-2-max',
    'bluetti-ac200max-vs-zendure-superbase-v6400-portable-power-station',
    'bluetti-ep500pro-vs-ecoflow-delta-pro',
    'bluetti-ep500pro-vs-yeti-pro-4000-portable-power-station',
    'ecoflow-delta-pro-vs-ecoflow-delta-pro-ultra',
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const baseUrl = 'https://www.actual.fyi';
    const now = new Date();

    // Base static routes with specific priorities
    const routes: MetadataRoute.Sitemap = [
        {
            url: baseUrl,
            lastModified: now,
            changeFrequency: 'daily',
            priority: 1.0,
        },
        {
            url: `${baseUrl}/buying-guides`,
            lastModified: now,
            changeFrequency: 'weekly',
            priority: 0.8,
        },
        {
            url: `${baseUrl}/best-portable-power-stations-for-home-backup`,
            lastModified: now,
            changeFrequency: 'weekly',
            priority: 0.9,
        },
        {
            url: `${baseUrl}/best-portable-power-stations-for-rv`,
            lastModified: now,
            changeFrequency: 'weekly',
            priority: 0.9,
        },
        {
            url: `${baseUrl}/best-portable-power-stations-for-apartments`,
            lastModified: now,
            changeFrequency: 'weekly',
            priority: 0.9,
        },
        {
            url: `${baseUrl}/best-portable-power-stations-for-off-grid-cabin`,
            lastModified: now,
            changeFrequency: 'weekly',
            priority: 0.9,
        },
        {
            url: `${baseUrl}/best-portable-power-stations-for-high-demand`,
            lastModified: now,
            changeFrequency: 'weekly',
            priority: 0.9,
        },
        {
            url: `${baseUrl}/best-portable-power-stations-for-emergency-power`,
            lastModified: now,
            changeFrequency: 'weekly',
            priority: 0.9,
        },
        {
            url: `${baseUrl}/compare`,
            lastModified: now,
            changeFrequency: 'weekly',
            priority: 0.8,
        },
        {
            url: `${baseUrl}/portable-power-stations`,
            lastModified: now,
            changeFrequency: 'weekly',
            priority: 0.8,
        },
        {
            url: `${baseUrl}/how-we-audit`,
            lastModified: now,
            changeFrequency: 'monthly',
            priority: 0.6,
        },
        {
            url: `${baseUrl}/truth-index-methodology`,
            lastModified: now,
            changeFrequency: 'monthly',
            priority: 0.6,
        }
    ];

    const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
        console.error('[sitemap] Missing Supabase environment variables');
        return routes;
    }

    const supabase = createClient(supabaseUrl, supabaseKey, {
        auth: { persistSession: false },
    });

    // Fetch visible products and completed audits in parallel
    const [productsRes, shadowsRes] = await Promise.all([
        supabase
            .from('products')
            .select('id, slug, spec_last_updated_at, created_at')
            .eq('is_hidden', false)
            .not('slug', 'is', null),
        supabase
            .from('shadow_specs')
            .select('product_id, truth_score, updated_at, created_at')
            .not('truth_score', 'is', null),
    ]);

    if (productsRes.error) {
        console.error('[sitemap] Failed to fetch products:', productsRes.error.message);
        return routes;
    }

    const shadowUpdatedByProduct = new Map<string, string>();
    if (shadowsRes.data) {
        for (const s of shadowsRes.data) {
            const ts = s.updated_at || s.created_at;
            const prev = shadowUpdatedByProduct.get(s.product_id);
            if (!prev || (ts && ts > prev)) {
                shadowUpdatedByProduct.set(s.product_id, ts || now.toISOString());
            }
        }
    }

    const auditedSlugs = new Set<string>();

    if (productsRes.data) {
        for (const product of productsRes.data) {
            if (!product.slug || product.slug === 'null') continue;
            // Only include audited products with a computed score so unaudited stubs don't dilute index quality
            const auditUpdatedAt = shadowUpdatedByProduct.get(product.id);
            if (!auditUpdatedAt) continue;

            auditedSlugs.add(product.slug);
            const lastModStr = product.spec_last_updated_at || auditUpdatedAt || product.created_at;
            routes.push({
                url: `${baseUrl}/specs/${product.slug}`,
                lastModified: lastModStr ? new Date(lastModStr) : now,
                changeFrequency: 'weekly',
                priority: 0.7,
            });
        }
    }

    // Include curated comparison pages when both products exist and are audited/visible
    for (const pair of CURATED_COMPARISONS) {
        const [slugA, slugB] = pair.split('-vs-');
        if (slugA && slugB && auditedSlugs.has(slugA) && auditedSlugs.has(slugB)) {
            routes.push({
                url: `${baseUrl}/compare/${pair}`,
                lastModified: now,
                changeFrequency: 'weekly',
                priority: 0.75,
            });
        }
    }

    return routes;
}
