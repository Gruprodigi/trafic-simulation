export interface TrafficSource {
    id: string;
    name: string;
    icon: string; // Emoji
    gradientFrom: string;
    gradientTo: string;
    enabled: boolean;
    visits: number;
    utmSource: string;
    utmMedium: string;
}

export interface LogEntry {
    id: string;
    timestamp: string;
    sourceName: string;
    url: string;
    status: 'success' | 'error';
    message: string;
}

export interface SimulationStats {
    total: number;
    success: number;
    error: number;
}
