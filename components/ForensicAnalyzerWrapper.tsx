"use client";

import React from 'react';

interface ForensicAnalyzerWrapperProps {
    children: React.ReactNode;
    modelA: string;
    modelB: string;
}

export function ForensicAnalyzerWrapper({ children }: ForensicAnalyzerWrapperProps) {
    return (
        <>
            <style dangerouslySetInnerHTML={{
                __html: `
                    @keyframes fadeIn {
                        from { opacity: 0.92; transform: translateY(4px); }
                        to { opacity: 1; transform: translateY(0); }
                    }
                    .animate-fade-in {
                        animation: fadeIn 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards;
                    }
                `
            }} />
            <div className="animate-fade-in">{children}</div>
        </>
    );
}
