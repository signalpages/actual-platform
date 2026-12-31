import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Compare Solar Generators & Power Stations Side-by-Side',
    description: 'Head-to-head forensic comparisons of portable power stations and home backup batteries using verified technical specs and Verification Scores.',
    alternates: {
        canonical: '/compare',
    },
};

export default function CompareHubLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}
