import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Best Portable Power Stations for Apartments',
    description: 'Independent rule-based buying guide for quiet, indoor-safe apartment backup power stations verified against real-world noise and output specs.',
    alternates: {
        canonical: '/best-portable-power-stations-for-apartments',
    },
};

export default function ApartmentsGuideLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}
