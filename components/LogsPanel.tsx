'use client';

import { useEffect, useRef } from 'react';
import { LogEntry, SimulationStats } from '@/lib/types';
import { CheckCircle2, XCircle, Terminal } from 'lucide-react';

interface LogsPanelProps {
    logs: LogEntry[];
    stats: SimulationStats;
    isSimulating: boolean;
    isFinished: boolean;
}

export const LogsPanel = ({
    logs,
    stats,
    isSimulating,
    isFinished,
}: LogsPanelProps) => {
    const logsEndRef = useRef<HTMLDivElement>(null);

    // Auto-scroll to bottom when logs update
    useEffect(() => {
        logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [logs]);

    return (
        <div className="flex flex-col h-full gap-6">
            <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-6 shadow-2xl flex-1 flex flex-col min-h-[500px]">
                <div className="flex items-center gap-3 mb-6">
                    <Terminal className="text-purple-400 w-6 h-6" />
                    <h2 className="text-2xl font-bold text-white">Logs em Tempo Real</h2>
                </div>

                {/* Summary Box (Visible after finish) */}
                {(isFinished || stats.total > 0) && (
                    <div className={`mb-6 p-4 rounded-xl border transition-all duration-500 ${isFinished
                            ? 'bg-emerald-500/10 border-emerald-500/30'
                            : 'bg-blue-500/10 border-blue-500/30'
                        }`}>
                        <div className="flex items-center justify-between">
                            <h3 className="font-bold text-lg text-white flex items-center gap-2">
                                {isFinished ? '✅ Resumo da Simulação' : '⏳ Status Atual'}
                            </h3>
                            <div className="flex gap-4 text-sm font-mono">
                                <span className="text-green-300">Sucesso: {stats.success}</span>
                                <span className="text-red-300">Erros: {stats.error}</span>
                                <span className="text-blue-300">Total: {stats.total}</span>
                            </div>
                        </div>
                    </div>
                )}

                {/* Logs Container */}
                <div className="flex-1 bg-black/30 rounded-xl p-4 overflow-y-auto scrollbar-hide font-mono text-sm border border-white/5 relative">
                    {logs.length === 0 ? (
                        <div className="absolute inset-0 flex items-center justify-center text-gray-500">
                            <p>Aguardando início da simulação...</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {logs.map((log) => (
                                <div
                                    key={log.id}
                                    className={`p-3 rounded-lg border flex items-start gap-3 transition-all duration-300 ${log.status === 'success'
                                            ? 'bg-green-500/10 border-green-500/20 text-green-200'
                                            : 'bg-red-500/10 border-red-500/20 text-red-200'
                                        }`}
                                >
                                    <div className="mt-0.5 shrink-0">
                                        {log.status === 'success' ? (
                                            <CheckCircle2 size={16} className="text-green-400" />
                                        ) : (
                                            <XCircle size={16} className="text-red-400" />
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex justify-between items-baseline mb-1">
                                            <span className="font-bold text-white">{log.sourceName}</span>
                                            <span className="text-xs opacity-50">{log.timestamp}</span>
                                        </div>
                                        <div className="text-xs break-all opacity-80 mb-1 font-mono bg-black/20 p-1 rounded">
                                            {log.url}
                                        </div>
                                        <p className="text-xs opacity-90">{log.message}</p>
                                    </div>
                                </div>
                            ))}
                            <div ref={logsEndRef} />
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
