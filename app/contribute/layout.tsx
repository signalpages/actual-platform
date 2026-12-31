import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Submit Hardware for Audit',
    description: 'Request a forensic audit or submit verified technical test data to the Actual.fyi hardware ledger.',
    alternates: {
        canonical: '/contribute',
    },
};

export default function ContributeLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}
