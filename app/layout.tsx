import React from 'react';
import './globals.css';
import Layout from '@/components/Layout';
import { Inter } from 'next/font/google';

const inter = Inter({
    subsets: ['latin'],
    weight: ['400', '500', '600', '700', '800', '900'],
    variable: '--font-inter',
    display: 'swap',
});

export const metadata = {
    metadataBase: new URL('https://www.actual.fyi'),
    title: {
        template: '%s | Actual',
        default: 'Solar Generator Reviews & Comparisons | Actual',
    },
    description: 'Independent solar generator reviews, real-world performance audits, and side-by-side comparisons for portable power stations and home backup batteries.',
    alternates: {
        canonical: '/',
    },
    icons: {
        icon: [
            { url: '/favicon.png?v=2', type: 'image/png' },
            { url: '/icon.png?v=2', type: 'image/png' },
        ],
        apple: [
            { url: '/icon.png?v=2', type: 'image/png' },
        ],
    },
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    // Log build ID for debugging provenance
    if (typeof window !== 'undefined') {
        console.log(`[Actual.fyi] Build ID: ${process.env.NEXT_PUBLIC_BUILD_ID}`);
    }

    return (
        <html lang="en">
            <head>
                <meta name="build-id" content={process.env.NEXT_PUBLIC_BUILD_ID} />
            </head>
            <body className={`${inter.variable} bg-white min-h-screen text-slate-900 selection:bg-blue-100 selection:text-blue-900 font-sans`}>
                <Layout>{children}</Layout>
                <script
                    dangerouslySetInnerHTML={{
                        __html: `console.log("[Actual.fyi] Build ID: ${process.env.NEXT_PUBLIC_BUILD_ID}");`
                    }}
                />
            </body>
        </html>
    );
}
