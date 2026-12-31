import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Forensic Hardware Ledger & Verified Specs',
    description: 'Browse verified technical audits, discrepancy reports, and Verification Scores across portable power stations, solar panels, inverters, and backup batteries.',
    alternates: {
        canonical: '/specs',
    },
};

export default function SpecsLedgerLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}
