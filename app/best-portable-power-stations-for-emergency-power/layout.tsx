import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Best Portable Power Stations for Emergency Power',
    description: 'Rule-based buying guide for emergency outage backup power stations meeting strict continuous output, recharge speed, and Verification Score thresholds.',
    alternates: {
        canonical: '/best-portable-power-stations-for-emergency-power',
    },
};

export default function EmergencyPowerGuideLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}
