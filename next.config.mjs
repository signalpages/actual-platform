/** @type {import('next').NextConfig} */

import { execSync } from 'child_process';

let buildId = 'dev';
try {
    buildId = execSync('git rev-parse --short HEAD').toString().trim();
} catch (e) {
    buildId = `dev-${Date.now()}`;
}

/** @type {import('next').NextConfig} */
const nextConfig = {
    reactStrictMode: true,
    eslint: {
        ignoreDuringBuilds: true,
    },
    typescript: {
        ignoreBuildErrors: true,
    },
    env: {
        NEXT_PUBLIC_BUILD_ID: buildId,
    },
    async redirects() {
        return [
            {
                source: "/decision-surfaces",
                destination: "/buying-guides",
                permanent: true,
            },
            {
                source: "/product/:slug*",
                destination: "/specs/:slug*",
                permanent: true,
            },
            {
                source: "/products/:slug*",
                destination: "/specs/:slug*",
                permanent: true,
            },
            // Deduplicated product slug 301/308 redirects (preserve SEO equity for merged rows)
            ...[
                ["ef-ecoflow-delta-pro", "ecoflow-delta-pro"],
                ["delta-pro-portable-power-station", "ecoflow-delta-pro"],
                ["ef-ecoflow-delta-pro-ultra", "ecoflow-delta-pro-ultra"],
                ["ef-ecoflow-delta-2", "ecoflow-delta-2"],
                ["ecoflow-delta-2-portable-power-station", "ecoflow-delta-2"],
                ["ef-ecoflow-delta-2-max", "ecoflow-delta-2-max"],
                ["ecoflow-delta-2-max-portable-power-station", "ecoflow-delta-2-max"],
                ["ef-ecoflow-river-2", "ecoflow-river-2"],
                ["ef-ecoflow-river-2-max", "ecoflow-river-2-max"],
                ["ef-ecoflow-river-2-pro", "ecoflow-river-2-pro"],
                ["anker-solix-c1000-portable-power-station", "anker-solix-c1000"],
                ["anker-solix-f2000-\\(767\\)", "anker-solix-f2000"],
                ["anker-solix-f3800-portable-power-station", "anker-solix-f3800"],
                ["explorer-1000-plus-portable-power-station", "jackery-explorer-1000-plus"],
                ["jackery-explorer-2000-plus-portable-power-station", "jackery-explorer-2000-plus"],
                ["zendure-superbase-v6400-portable-power-station", "zendure-superbase-v6400"],
                ["yeti-pro-4000-portable-power-station", "goal-zero-yeti-pro-4000"],
                ["ac200max", "bluetti-ac200max"],
                ["ac200l", "bluetti-ac200l"],
                ["e3000-portable-power-station", "pecron-e3000"],
                ["ecoflow-wave-2-portable-air-conditioner", "ecoflow-wave-2"],
                ["epever-tracer-6415an-mppt-charge-controller", "epever-tracer-6415an"],
                ["epever-tracer-4210an-mppt-charge-controller", "epever-tracer-4210an"],
                ["midnite-solar-classic-150-charge-controller", "midnite-solar-classic-150"],
                ["morningstar-tristar-mppt-60-charge-controller", "morningstar-tristar-mppt-60"],
                ["outback-power-flexmax-80-mppt-charge-controller", "outback-power-flexmax-80"],
                ["renogy-rover-40a-mppt-charge-controller", "renogy-rover-40a-mppt"],
                ["renogy-rover-40a", "renogy-rover-40a-mppt"],
                ["renogy-rover-60a-mppt-charge-controller", "renogy-rover-60a-mppt"],
                ["renogy-rover-60a", "renogy-rover-60a-mppt"],
                ["renogy-rover-100a", "renogy-rover-100a-mppt"],
                ["renogy-wanderer-30a", "renogy-wanderer-30a-pwm"],
                ["victron-energy-smartsolar-mppt-100/30", "victron-smartsolar-mppt-100-30"],
                ["victron-energy-smartsolar-mppt-150/45", "victron-smartsolar-mppt-150-45"],
                ["victron-energy-smartsolar-mppt-150/70", "victron-smartsolar-mppt-150-70"],
                ["tesla-wall-connector-gen-3", "tesla-wall-connector"],
                // Sanitized Victron slash-slug redirects (/ -> -) so former 404 paths resolve cleanly
                ["victron-energy-multiplus-ii-48/3000/35-50", "victron-energy-multiplus-ii-48-3000-35-50"],
                ["victron-energy-multiplus-24/3000/70-50", "victron-energy-multiplus-24-3000-70-50"],
                ["victron-energy-phoenix-12/1200", "victron-energy-phoenix-12-1200"],
                ["victron-energy-multiplus-ii-48/5000/70-50", "victron-energy-multiplus-ii-48-5000-70-50"],
                ["victron-energy-quattro-48/5000/70-100/100", "victron-energy-quattro-48-5000-70-100-100"],
                ["victron-energy-phoenix-24/3000", "victron-energy-phoenix-24-3000"],
                ["victron-energy-multiplus-12/3000/120-50", "victron-energy-multiplus-12-3000-120-50"],
                ["victron-energy-quattro-48/10000/140-100/100", "victron-energy-quattro-48-10000-140-100-100"],
                ["victron-energy-smartsolar-mppt-75/10", "victron-energy-smartsolar-mppt-75-10"],
                ["victron-energy-smartsolar-mppt-75/15", "victron-energy-smartsolar-mppt-75-15"],
                ["victron-energy-smartsolar-mppt-100/15", "victron-energy-smartsolar-mppt-100-15"],
                ["victron-energy-smartsolar-mppt-100/20", "victron-energy-smartsolar-mppt-100-20"],
                ["victron-energy-multiplus-12/800/35-16", "victron-energy-multiplus-12-800-35-16"],
                ["victron-energy-multiplus-12/2000/80-32", "victron-energy-multiplus-12-2000-80-32"],
                ["victron-energy-smartsolar-mppt-100/50", "victron-energy-smartsolar-mppt-100-50"],
                ["victron-energy-smartsolar-mppt-150/35", "victron-energy-smartsolar-mppt-150-35"],
                ["victron-energy-smartsolar-mppt-150/60", "victron-energy-smartsolar-mppt-150-60"],
                ["victron-energy-smartsolar-mppt-150/85", "victron-energy-smartsolar-mppt-150-85"],
                ["victron-energy-smartsolar-mppt-150/100", "victron-energy-smartsolar-mppt-150-100"],
                ["victron-energy-smartsolar-mppt-250/60", "victron-energy-smartsolar-mppt-250-60"],
                ["victron-energy-smartsolar-mppt-250/70", "victron-energy-smartsolar-mppt-250-70"],
                ["victron-energy-smartsolar-mppt-250/85", "victron-energy-smartsolar-mppt-250-85"],
                ["victron-energy-smartsolar-mppt-250/100", "victron-energy-smartsolar-mppt-250-100"],
                ["victron-energy-multiplus-12/500/20-16", "victron-energy-multiplus-12-500-20-16"],
                ["victron-energy-multiplus-12/1200/50-16", "victron-energy-multiplus-12-1200-50-16"],
                ["victron-energy-multiplus-12/1600/70-16", "victron-energy-multiplus-12-1600-70-16"],
                ["victron-energy-bluesolar-mppt-75/10", "victron-energy-bluesolar-mppt-75-10"],
                ["victron-energy-bluesolar-mppt-75/15", "victron-energy-bluesolar-mppt-75-15"],
                ["victron-energy-bluesolar-mppt-100/30", "victron-energy-bluesolar-mppt-100-30"],
                ["victron-energy-bluesolar-mppt-150/70", "victron-energy-bluesolar-mppt-150-70"],
            ].map(([from, to]) => ({
                source: `/specs/${from}`,
                destination: `/specs/${to}`,
                permanent: true,
            })),
            // Retired comparison URLs referencing deduplicated slugs
            {
                source: "/compare/bluetti-ac200max-vs-zendure-superbase-v6400-portable-power-station",
                destination: "/compare/bluetti-ac200max-vs-zendure-superbase-v6400",
                permanent: true,
            },
            {
                source: "/compare/bluetti-ep500pro-vs-yeti-pro-4000-portable-power-station",
                destination: "/compare/bluetti-ep500pro-vs-goal-zero-yeti-pro-4000",
                permanent: true,
            },
        ];
    },
    // Ensure no static export is forced, adhering to Cloudflare Pages Functions requirements
};

export default nextConfig;
