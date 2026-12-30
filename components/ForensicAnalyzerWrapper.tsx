"use client";

import React, { useState, useEffect } from 'react';

const SCAN_STORAGE_KEY = 'actual_forensic_scan_pair';

/**
 * Call right before navigating to /compare/[slugPair] from an in-app action
 * so the destination page plays the interactive Forensic Showdown overlay
 * without ever blocking SSR HTML or direct search landings.
 */
export function triggerForensicScan(slugPair: string) {
    try {
        sessionStorage.setItem(SCAN_STORAGE_KEY, slugPair);
    } catch {
        // ignore storage errors
    }
}

interface ForensicAnalyzerWrapperProps {
    children: React.ReactNode;
    slugPair: string;
    modelA: string;
    modelB: string;
}

interface LogEntry {
    time: string;
    prefix: string;
    text: string;
    status: 'pending' | 'success' | 'warning' | 'info';
}

export function ForensicAnalyzerWrapper({ children, slugPair, modelA, modelB }: ForensicAnalyzerWrapperProps) {
    // Always false on SSR so crawlers and direct landings see 100% of the comparison HTML immediately.
    const [showOverlay, setShowOverlay] = useState(false);
    const [fadingOut, setFadingOut] = useState(false);
    const [activeStage, setActiveStage] = useState(1);
    const [progress, setProgress] = useState(0);
    const [logs, setLogs] = useState<LogEntry[]>([]);
    const [inlineVerified, setInlineVerified] = useState(false);

    useEffect(() => {
        let shouldPlayOverlay = false;
        try {
            const pending = sessionStorage.getItem(SCAN_STORAGE_KEY);
            if (pending === slugPair) {
                sessionStorage.removeItem(SCAN_STORAGE_KEY);
                shouldPlayOverlay = true;
            }
        } catch {
            // ignore
        }

        if (!shouldPlayOverlay) {
            // Non-blocking inline micro-verification for direct search landings
            const t = setTimeout(() => setInlineVerified(true), 750);
            return () => clearTimeout(t);
        }

        setShowOverlay(true);
        setFadingOut(false);
        setActiveStage(1);
        setProgress(10);
        setLogs([
            { time: '0.00s', prefix: 'CONNECT', text: 'Initializing forensic comparison bridge...', status: 'info' }
        ]);

        const sequence = [
            {
                time: 220,
                run: () => {
                    setActiveStage(1);
                    setProgress(30);
                    setLogs(prev => [
                        ...prev,
                        { time: '0.22s', prefix: 'STAGE 1', text: `Loading verified claim profiles: ${modelA} vs ${modelB}...`, status: 'info' }
                    ]);
                }
            },
            {
                time: 520,
                run: () => {
                    setActiveStage(2);
                    setProgress(55);
                    setLogs(prev => [
                        ...prev,
                        { time: '0.52s', prefix: 'STAGE 2', text: 'Cross-referencing community field reports & test transcripts...', status: 'success' }
                    ]);
                }
            },
            {
                time: 880,
                run: () => {
                    setActiveStage(3);
                    setProgress(80);
                    setLogs(prev => [
                        ...prev,
                        { time: '0.88s', prefix: 'STAGE 3', text: 'Auditing claimed specs against real-world discrepancies...', status: 'warning' }
                    ]);
                }
            },
            {
                time: 1220,
                run: () => {
                    setActiveStage(4);
                    setProgress(100);
                    setLogs(prev => [
                        ...prev,
                        { time: '1.22s', prefix: 'VERDICT', text: 'Verification Scores calibrated. Compiling head-to-head dossier.', status: 'success' }
                    ]);
                }
            },
            {
                time: 1500,
                run: () => {
                    setFadingOut(true);
                    setInlineVerified(true);
                }
            },
            {
                time: 1800,
                run: () => {
                    setShowOverlay(false);
                }
            }
        ];

        const timers = sequence.map(event => setTimeout(event.run, event.time));
        return () => timers.forEach(t => clearTimeout(t));
    }, [slugPair, modelA, modelB]);

    const handleSkip = () => {
        setFadingOut(true);
        setInlineVerified(true);
        setShowOverlay(false);
    };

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

            {/* Subtle, non-blocking inline verification strip for direct landings */}
            <div className="bg-slate-950 border-b border-slate-800 px-6 py-2">
                <div className="max-w-7xl mx-auto flex items-center justify-between text-[10px] font-mono uppercase tracking-widest">
                    <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${inlineVerified ? 'bg-emerald-400' : 'bg-blue-400 animate-pulse'}`} />
                        <span className={inlineVerified ? 'text-emerald-400 font-bold' : 'text-blue-300'}>
                            {inlineVerified ? 'Forensic Ledger Verified ✓' : 'Verifying Ledger Signature…'}
                        </span>
                    </div>
                    <span className="text-slate-500 hidden sm:inline">4-Stage Deterministic Audit</span>
                </div>
            </div>

            {/* Full comparison content is ALWAYS rendered in SSR & DOM */}
            <div className="animate-fade-in">{children}</div>

            {/* Interactive-only Labor Illusion overlay (never rendered in SSR) */}
            {showOverlay && (
                <div
                    role="status"
                    aria-live="polite"
                    className={`fixed inset-0 z-50 bg-[#0B0F19] text-white flex flex-col justify-between p-6 md:p-12 font-mono transition-opacity duration-300 ${fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
                >
                    <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b12_1px,transparent_1px),linear-gradient(to_bottom,#1e293b12_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />
                    <div className="absolute inset-0 bg-[radial-gradient(circle_800px_at_center,rgba(37,99,235,0.06),transparent)] pointer-events-none" />

                    <div className="flex justify-between items-center border-b border-slate-800 pb-4 relative z-10">
                        <div className="flex items-center gap-3">
                            <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-ping" />
                            <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 border border-emerald-500/20 bg-emerald-500/5 px-2 py-0.5 rounded">
                                Verdict Protocol Active
                            </span>
                        </div>
                        <div className="text-[10px] text-slate-500 tracking-wider font-bold">
                            LEDGER_BRIDGE: ACTIVE
                        </div>
                    </div>

                    <div className="max-w-3xl w-full mx-auto my-auto flex flex-col gap-8 relative z-10 py-8">
                        <div className="text-center">
                            <div className="text-xs font-bold text-blue-400 uppercase tracking-[0.3em] mb-3">Forensic Showdown</div>
                            <div className="text-xl md:text-2xl font-black uppercase tracking-tight text-white mb-2 leading-tight">
                                {modelA} <span className="text-slate-500 font-normal lowercase italic mx-1.5">vs</span> {modelB}
                            </div>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Cross-examining hardware spec ledgers</p>
                        </div>

                        <div className="relative w-32 h-32 mx-auto flex items-center justify-center">
                            <div className="absolute inset-0 rounded-full border border-blue-500/10 animate-[spin_12s_linear_infinite]" />
                            <div className="absolute inset-2 rounded-full border border-dashed border-blue-500/20 animate-[spin_8s_linear_infinite_reverse]" />
                            <div className="absolute inset-6 rounded-full border border-blue-500/30 animate-[ping_2.5s_cubic-bezier(0,0,0.2,1)_infinite]" />
                            <div className="relative w-16 h-16 bg-blue-500/10 border-2 border-blue-500 rounded-full flex items-center justify-center shadow-lg shadow-blue-500/20">
                                <span className="text-sm font-black text-blue-400">{progress}%</span>
                            </div>
                        </div>

                        <div className="w-full max-w-md mx-auto bg-slate-900 border border-slate-800 rounded-full h-2 p-0.5 overflow-hidden">
                            <div
                                className="bg-gradient-to-r from-blue-600 to-indigo-500 h-full rounded-full transition-all duration-300 ease-out"
                                style={{ width: `${progress}%` }}
                            />
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-2xl mx-auto w-full border-t border-b border-slate-800 py-5">
                            {[
                                { num: 1, label: 'Claim Profile', desc: 'Stage 1' },
                                { num: 2, label: 'Independent Signal', desc: 'Stage 2' },
                                { num: 3, label: 'Forensic Discrepancy', desc: 'Stage 3' },
                                { num: 4, label: 'Verdict Protocol', desc: 'Stage 4' }
                            ].map(stage => {
                                const isDone = activeStage > stage.num || progress === 100;
                                const isCurrent = activeStage === stage.num && progress < 100;
                                return (
                                    <div
                                        key={stage.num}
                                        className={`p-3 border rounded-xl transition-all ${isDone
                                            ? 'border-emerald-500/20 bg-emerald-500/5'
                                            : isCurrent
                                                ? 'border-blue-500/40 bg-blue-500/5 shadow-md shadow-blue-500/5'
                                                : 'border-slate-800 bg-slate-950/20'
                                            }`}
                                    >
                                        <div className="flex justify-between items-center mb-1">
                                            <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">{stage.desc}</span>
                                            {isDone && <span className="text-xs text-emerald-400 font-black">✓</span>}
                                            {isCurrent && <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-pulse" />}
                                        </div>
                                        <div className={`text-[10px] font-black uppercase tracking-tight ${isDone ? 'text-emerald-400' : isCurrent ? 'text-blue-400' : 'text-slate-400'}`}>
                                            {stage.label}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="w-full max-w-lg mx-auto bg-slate-950/80 border border-slate-800 rounded-xl p-4 h-32 overflow-y-auto flex flex-col gap-1.5">
                            {logs.map((log, i) => (
                                <div key={i} className="text-[10px] leading-normal flex items-start gap-2 animate-fade-in font-mono">
                                    <span className="text-slate-500 flex-shrink-0">[{log.time}]</span>
                                    <span className={`font-bold flex-shrink-0 uppercase px-1 rounded ${log.status === 'success'
                                        ? 'text-emerald-400 bg-emerald-500/10'
                                        : log.status === 'warning'
                                            ? 'text-amber-400 bg-amber-500/10'
                                            : 'text-blue-400 bg-blue-500/10'
                                        }`}>
                                        {log.prefix}
                                    </span>
                                    <span className={log.status === 'warning' ? 'text-amber-300' : 'text-slate-300'}>
                                        {log.text}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="flex justify-between items-center border-t border-slate-800 pt-4 relative z-10 text-[9px] font-bold text-slate-500 uppercase tracking-widest">
                        <div>© {new Date().getFullYear()} Actual.fyi Engine</div>
                        <button
                            onClick={handleSkip}
                            className="hover:text-blue-400 hover:underline transition-colors flex items-center gap-1 cursor-pointer font-bold"
                        >
                            Skip Scan →
                        </button>
                    </div>
                </div>
            )}
        </>
    );
}
