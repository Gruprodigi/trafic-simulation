'use client';

import { useState, useMemo } from 'react';
import { Background } from '@/components/Background';
import { SourceCard } from '@/components/SourceCard';
import { LogsPanel } from '@/components/LogsPanel';
import { INITIAL_SOURCES } from '@/lib/constants';
import { LogEntry, TrafficSource, SimulationStats } from '@/lib/types';
import { Search, Rocket, Zap } from 'lucide-react';

export default function Home() {
  const [targetUrl, setTargetUrl] = useState('https://app.linkafood.com/feijoada-euro');
  const [cssSelector, setCssSelector] = useState('button[data-testid="button-visit-restaurant"]');
  const [sources, setSources] = useState<TrafficSource[]>(INITIAL_SOURCES);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isSimulating, setIsSimulating] = useState(false);
  const [isFinding, setIsFinding] = useState(false);
  const [stats, setStats] = useState<SimulationStats>({ total: 0, success: 0, error: 0 });
  const [isFinished, setIsFinished] = useState(false);

  const totalPlannedVisits = useMemo(() => {
    return sources
      .filter((s) => s.enabled)
      .reduce((acc, curr) => acc + curr.visits, 0);
  }, [sources]);

  const handleToggleSource = (id: string) => {
    setSources((prev) =>
      prev.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s))
    );
  };

  const handleVisitsChange = (id: string, value: number) => {
    setSources((prev) =>
      prev.map((s) => (s.id === id ? { ...s, visits: value } : s))
    );
  };

  const handleFindElements = async () => {
    if (!targetUrl) return;
    setIsFinding(true);
    
    try {
      const response = await fetch('/api/find-elements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: targetUrl })
      });
      
      const data = await response.json();
      
      if (data.elements && data.elements.length > 0) {
        alert(`Encontrados ${data.elements.length} elementos! Verifique o console para detalhes.`);
        console.log('Elementos encontrados:', data.elements);
      }
    } catch (error) {
      console.error('Erro ao buscar elementos:', error);
      alert('Erro ao buscar elementos na página.');
    } finally {
      setIsFinding(false);
    }
  };

  const startSimulation = async () => {
    if (!targetUrl || totalPlannedVisits === 0) return;

    setIsSimulating(true);
    setLogs([]);
    setStats({ total: 0, success: 0, error: 0 });
    setIsFinished(false);

    const activeSources = sources.filter((s) => s.enabled).map(s => ({
      name: s.name,
      utmSource: s.utmSource,
      utmMedium: s.utmMedium,
      visits: s.visits
    }));

    try {
      const response = await fetch('/api/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetUrl,
          clickSelector: cssSelector || undefined,
          sources: activeSources
        })
      });

      const data = await response.json();

      if (data.logs) {
        const formattedLogs: LogEntry[] = data.logs.map((log: any, index: number) => ({
          id: `${Date.now()}-${index}`,
          timestamp: new Date(log.timestamp).toLocaleTimeString(),
          sourceName: log.source,
          url: log.url,
          status: log.status,
          message: log.message
        }));
        
        setLogs(formattedLogs);
        
        const successCount = formattedLogs.filter(l => l.status === 'success').length;
        const errorCount = formattedLogs.filter(l => l.status === 'error').length;
        
        setStats({
          total: formattedLogs.length,
          success: successCount,
          error: errorCount
        });
      }

      setIsFinished(true);
    } catch (error) {
      console.error('Erro na simulação:', error);
      setLogs([{
        id: Date.now().toString(),
        timestamp: new Date().toLocaleTimeString(),
        sourceName: 'Sistema',
        url: targetUrl,
        status: 'error',
        message: 'Falha ao conectar com o servidor de simulação.'
      }]);
      setIsFinished(true);
    } finally {
      setIsSimulating(false);
    }
  };

  return (
    <div className="min-h-screen font-sans selection:bg-purple-500/30 bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <Background />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 relative z-10">
        {/* Header */}
        <header className="text-center mb-16 space-y-4">
          <h1 className="text-5xl md:text-7xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 drop-shadow-2xl">
            Traffic Simulator
          </h1>
          <p className="text-xl text-gray-300 font-light max-w-2xl mx-auto">
            Simule tráfego realístico com parâmetros UTM e automação de interações de múltiplas fontes sociais.
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          
          {/* Left Column: Configuration */}
          <div className="lg:col-span-2 space-y-8">
            
            {/* Panel 1: URL & Selector */}
            <section className="bg-white/5 backdrop-blur-md border border-white/20 rounded-2xl p-6 shadow-xl">
              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-300 ml-1">
                    URL de Destino <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="url"
                    placeholder="https://example.com"
                    value={targetUrl}
                    onChange={(e) => setTargetUrl(e.target.value)}
                    disabled={isSimulating}
                    className="w-full bg-slate-900/50 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-300 ml-1">
                    Seletor CSS para Clicar (opcional)
                  </label>
                  <input
                    type="text"
                    placeholder="#botao, .classe, button"
                    value={cssSelector}
                    onChange={(e) => setCssSelector(e.target.value)}
                    disabled={isSimulating}
                    className="w-full bg-slate-900/50 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
                  />
                  <p className="text-xs text-gray-400 ml-1">Ex: #cta-button, .btn-primary, button[type=&quot;submit&quot;]</p>
                </div>

                <button
                  onClick={handleFindElements}
                  disabled={isSimulating || !targetUrl || isFinding}
                  className="w-full bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-white font-semibold py-3 px-6 rounded-xl shadow-lg transform transition-all duration-300 hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isFinding ? (
                     <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  ) : (
                    <Search size={20} />
                  )}
                  {isFinding ? 'Buscando...' : 'Encontrar Elementos'}
                </button>
              </div>
            </section>

            {/* Panel 2: Sources */}
            <section className="bg-white/5 backdrop-blur-md border border-white/20 rounded-2xl p-6 shadow-xl relative overflow-hidden">
               <div className="flex items-center gap-3 mb-6 relative z-10">
                 <Zap className="text-yellow-400 w-6 h-6 fill-current" />
                 <h2 className="text-2xl font-bold text-white">Fontes de Tráfego</h2>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-4 relative z-10">
                 {sources.map((source) => (
                   <SourceCard
                     key={source.id}
                     source={source}
                     onToggle={handleToggleSource}
                     onVisitsChange={handleVisitsChange}
                     disabled={isSimulating}
                   />
                 ))}
               </div>

                {/* Total Counter & Start Action */}
               <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-gradient-to-r from-purple-500/20 to-blue-500/20 border border-purple-400/30 rounded-xl p-4 flex flex-col items-center justify-center backdrop-blur-sm">
                    <span className="text-gray-300 text-sm font-medium">Total de Visitas Estimadas</span>
                    <span className="text-4xl font-bold text-white mt-1 drop-shadow-lg">{totalPlannedVisits}</span>
                  </div>

                  <button
                    onClick={startSimulation}
                    disabled={isSimulating || totalPlannedVisits === 0 || !targetUrl}
                    className="group relative overflow-hidden bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white font-bold py-4 px-8 rounded-xl shadow-lg transform transition-all duration-300 hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
                  >
                    <div className={`absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ${isSimulating ? 'hidden' : ''}`} />
                    {isSimulating ? (
                      <>
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                        <span>Simulando...</span>
                      </>
                    ) : (
                      <>
                        <Rocket size={24} className="group-hover:animate-bounce" />
                        <span>Iniciar Simulação</span>
                      </>
                    )}
                  </button>
               </div>
            </section>

          </div>

          {/* Right Column: Logs */}
          <div className="lg:h-[calc(100vh-10rem)] lg:sticky lg:top-8">
            <LogsPanel 
              logs={logs} 
              stats={stats} 
              isSimulating={isSimulating} 
              isFinished={isFinished} 
            />
          </div>

        </div>
      </div>
    </div>
  );
}
