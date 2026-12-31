import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Best Portable Power Stations for Off-Grid Cabins',
    description: 'Verified solar-ready portable power stations with high MPPT solar input, LiFePO4 longevity, and expandability for off-grid cabin power.',
    alternates: {
        canonical: '/best-portable-power-stations-for-off-grid-cabin',
    },
};

export default function OffGridCabinGuideLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}
