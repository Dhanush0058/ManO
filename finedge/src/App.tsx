import { useEffect, useState } from 'react';
import { Activity, BarChart2, ChevronDown, Clock, TrendingUp } from 'lucide-react';

interface FinanceMetric {
  metric_id: number;
  category: string;
  title: string;
  value: string;
  tag: string;
  details: string;
  updated_at: string | null;
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

export default function App() {
  const [metrics, setMetrics] = useState<FinanceMetric[]>([]);
  const [filter, setFilter] = useState<'ALL' | 'FINANCIAL METRICS' | 'BUSINESS METRICS' | 'PLAN RATES'>('ALL');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [lastSynced, setLastSynced] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMetrics = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/finedge/metrics`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setMetrics(data.metrics || []);
      setLastSynced(new Date().toLocaleTimeString());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to connect to backend');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
    const timer = setInterval(fetchMetrics, 5000);
    return () => clearInterval(timer);
  }, []);

  const filtered = metrics.filter((m) => {
    if (filter === 'ALL') return true;
    return m.category.toUpperCase() === filter;
  });

  return (
    <div className="min-h-screen bg-[#FFF7F0] text-[#111827]">
      {/* Top Navbar */}
      <header className="bg-white border-b border-[#F3E2D4]">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#EA580C] text-white flex items-center justify-center shadow-sm">
              <BarChart2 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-[#111827] leading-tight">FinEdge Statistics</h1>
              <p className="text-xs text-[#6B7280]">Live Business Metrics</p>
            </div>
          </div>

          <button
            onClick={fetchMetrics}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#ECFDF5] text-[#047857] text-xs font-semibold border border-[#A7F3D0] hover:bg-[#D1FAE5] transition-colors"
            title="Refresh live metrics"
          >
            <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
            <span>Live • v9</span>
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8 space-y-6">
        {/* Filter Pills & Sync Time */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            {(
              [
                { id: 'ALL', label: 'All' },
                { id: 'FINANCIAL METRICS', label: 'Financial Metrics' },
                { id: 'BUSINESS METRICS', label: 'Business Metrics' },
                { id: 'PLAN RATES', label: 'Plan Rates' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                  filter === tab.id
                    ? 'bg-[#EA580C] text-white border-[#EA580C]'
                    : 'bg-white text-[#374151] border-[#E5E7EB] hover:border-[#FB923C]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center gap-1.5 text-xs text-[#9A3412] font-mono">
            <Clock className="w-3.5 h-3.5 text-[#EA580C]" />
            <span>Last synced: {lastSynced || 'Syncing...'}</span>
          </div>
        </div>

        <p className="text-xs text-[#1E3A8A]">
          Click any statistic card below to inspect details. Updates from FounderOS sync here automatically.
        </p>

        {error && (
          <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl p-4 text-sm">
            Could not reach backend API ({error}). Make sure the FastAPI server is running on port 8000.
          </div>
        )}

        {loading ? (
          <div className="text-center py-12 text-sm text-[#6B7280]">Loading live finance metrics...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((item) => {
              const isExpanded = expandedId === item.metric_id;
              return (
                <div
                  key={item.metric_id}
                  onClick={() => setExpandedId(isExpanded ? null : item.metric_id)}
                  className="bg-white rounded-2xl border border-[#F5E4D6] p-6 shadow-sm hover:shadow-md hover:border-[#FDBA74] transition-all cursor-pointer"
                >
                  <div className="flex items-center justify-between mb-4">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FFF7ED] text-[#C2410C] text-[10px] font-bold uppercase tracking-wider">
                      <Activity className="w-3 h-3 text-[#EA580C]" />
                      {item.category}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#9CA3AF] transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                    />
                  </div>

                  <p className="text-xs font-medium text-[#4B5563]">{item.title}</p>
                  <p className="text-3xl font-extrabold text-[#111827] mt-1 tracking-tight">{item.value}</p>

                  <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#047857]">
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>{item.tag}</span>
                  </div>

                  {isExpanded && item.details && (
                    <div className="mt-4 pt-3 border-t border-[#F3E2D4] text-xs text-[#4B5563] leading-relaxed">
                      {item.details}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
