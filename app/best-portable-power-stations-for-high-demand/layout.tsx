import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Best Portable Power Stations for High-Demand Loads',
    description: 'Verified high-wattage portable power stations capable of running heavy appliances, well pumps, and power tools without overstating continuous output.',
    alternates: {
        canonical: '/best-portable-power-stations-for-high-demand',
    },
};

export default function HighDemandGuideLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}
