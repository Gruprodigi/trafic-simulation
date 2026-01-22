import { TrafficSource } from '@/lib/types';

interface SourceCardProps {
    source: TrafficSource;
    onToggle: (id: string) => void;
    onVisitsChange: (id: string, value: number) => void;
    disabled: boolean;
}

export const SourceCard = ({
    source,
    onToggle,
    onVisitsChange,
    disabled,
}: SourceCardProps) => {
    return (
        <div
            className={`relative group overflow-hidden rounded-xl border border-white/5 bg-white/5 backdrop-blur-sm transition-all duration-300 hover:border-white/20 hover:shadow-lg ${source.enabled ? 'border-white/20 shadow-lg' : 'opacity-75'
                }`}
        >
            <div
                className={`absolute inset-0 bg-gradient-to-br ${source.gradientFrom} ${source.gradientTo} opacity-0 transition-opacity duration-300 group-hover:opacity-10 pointer-events-none`}
            />

            <div className="p-4 flex items-center justify-between gap-4">
                {/* Icon & Name */}
                <div className="flex items-center gap-4">
                    <div className="text-3xl filter drop-shadow-md">{source.icon}</div>
                    <div>
                        <h3 className="text-white font-bold text-lg leading-tight">
                            {source.name}
                        </h3>
                        <p className="text-xs text-gray-400 font-mono mt-1">
                            utm_source={source.utmSource}
                        </p>
                    </div>
                </div>

                {/* Toggle Switch */}
                <button
                    onClick={() => !disabled && onToggle(source.id)}
                    disabled={disabled}
                    className={`relative w-12 h-6 rounded-full transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-purple-500 ${source.enabled ? 'bg-green-500' : 'bg-gray-600'
                        } ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
                >
                    <span
                        className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-300 ${source.enabled ? 'translate-x-6' : 'translate-x-0'
                            }`}
                    />
                </button>
            </div>

            {/* Slider Section - Only visible when enabled */}
            <div
                className={`px-4 pb-4 transition-all duration-300 overflow-hidden ${source.enabled ? 'max-h-20 opacity-100 mt-2' : 'max-h-0 opacity-0 mt-0'
                    }`}
            >
                <div className="flex justify-between items-center mb-2">
                    <span className="text-xs text-gray-300">Número de visitas</span>
                    <span className="text-sm font-bold text-purple-300">
                        {source.visits}
                    </span>
                </div>
                <input
                    type="range"
                    min="1"
                    max="20"
                    value={source.visits}
                    onChange={(e) => onVisitsChange(source.id, parseInt(e.target.value))}
                    disabled={disabled}
                    className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-purple-500 hover:accent-purple-400 transition-colors"
                />
            </div>
        </div>
    );
};
