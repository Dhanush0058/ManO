import { useEffect, useState } from 'react';
import { RefreshCw, TrendingUp } from 'lucide-react';

interface MarketingPlan {
  plan_id: number;
  title: string;
  category: string;
  timeline: string;
  status: string;
  summary: string;
  steps: string[];
  created_by: string;
  created_at: string | null;
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

export default function App() {
  const [plans, setPlans] = useState<MarketingPlan[]>([]);
  const [filter, setFilter] = useState<'all' | 'active' | 'in_progress' | 'planned'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPlans = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/growthx/plans`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setPlans(data.plans || []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to connect to backend');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlans();
    const timer = setInterval(fetchPlans, 5000);
    return () => clearInterval(timer);
  }, []);

  const filteredPlans = plans.filter((p) => {
    if (filter === 'all') return true;
    return p.status === filter;
  });

  const handleStatusCycle = async (plan: MarketingPlan) => {
    const order = ['active', 'in_progress', 'planned'];
    const next = order[(order.indexOf(plan.status) + 1) % order.length];
    try {
      const res = await fetch(`${API_BASE}/api/growthx/plans/${plan.plan_id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: next }),
      });
      if (res.ok) {
        fetchPlans();
      }
    } catch {
      // ignore transient network error
    }
  };

  return (
    <div className="min-h-screen bg-[#F2FAF5] text-[#0F2A1D]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-[#D6EFE0]">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#0E8F4E] text-white font-bold text-xs flex items-center justify-center">
              GX
            </div>
            <span className="font-bold text-lg tracking-tight text-[#0F2A1D]">GrowthX</span>
          </div>

          <nav className="hidden sm:flex items-center gap-8 text-sm font-medium text-[#345443]">
            <a href="#statistics" className="hover:text-[#0E8F4E] transition-colors">Statistics</a>
            <a href="#plans" className="hover:text-[#0E8F4E] transition-colors">Marketing Plans</a>
          </nav>

          <button
            onClick={fetchPlans}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E1F7EB] text-[#0B733E] text-xs font-semibold border border-[#BCEBD0] hover:bg-[#D0F2DF] transition-colors"
            title="Refresh live plans"
          >
            <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
            <span>Live Sync • v2</span>
            <RefreshCw className="w-3 h-3 ml-0.5" />
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-12 space-y-16">
        {/* Hero / Statistics Section */}
        <section id="statistics" className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <span className="inline-block px-3 py-1 rounded-full bg-[#DCF6E7] text-[#0B733E] text-[11px] font-bold tracking-wider uppercase">
                Live Agency Statistics
              </span>
              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.1] text-[#0F2A1D]">
                Grow Your Brand. <span className="text-[#0E8F4E]">Reach Your Audience.</span>
              </h1>
              <p className="text-[#456354] text-base leading-relaxed max-w-xl">
                We turn attention into measurable revenue. From full-funnel paid media and SEO to scroll-stopping creative and high-converting campaigns synced directly from Supabase.
              </p>
            </div>

            <div className="lg:col-span-5 bg-white rounded-2xl border border-[#D4EDE0] p-6 shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#557464]">
                    Average Client ROAS Across Active Campaigns
                  </p>
                  <p className="text-4xl font-extrabold text-[#0B733E] mt-2">4.6x</p>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E1F7EB] text-[#0B733E] text-xs font-semibold">
                  <TrendingUp className="w-3.5 h-3.5" />
                  Live Metric
                </span>
              </div>
              <svg viewBox="0 0 320 70" className="w-full h-20 mt-4">
                <defs>
                  <linearGradient id="roasGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10B981" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path
                  d="M10 60 C 80 54, 140 36, 180 34 C 230 32, 270 20, 310 10 L 310 68 L 10 68 Z"
                  fill="url(#roasGrad)"
                />
                <path
                  d="M10 60 C 80 54, 140 36, 180 34 C 230 32, 270 20, 310 10"
                  fill="none"
                  stroke="#0E8F4E"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <circle cx="180" cy="34" r="4" fill="#0E8F4E" />
                <circle cx="310" cy="10" r="5" fill="#FFFFFF" stroke="#0E8F4E" strokeWidth="3" />
              </svg>
              <p className="text-xs text-[#557464] mt-1">Tracked live performance benchmark</p>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { value: '140+', label: 'Brands Scaled' },
              { value: `${680 + plans.length}+`, label: 'Campaigns Launched' },
              { value: '3.9x', label: 'Average ROI' },
              { value: '94%', label: 'Client Retention' },
            ].map((stat) => (
              <div key={stat.label} className="bg-white rounded-2xl border border-[#D4EDE0] p-6 shadow-sm">
                <p className="text-3xl font-extrabold text-[#0B733E]">{stat.value}</p>
                <p className="text-sm text-[#456354] mt-1">{stat.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Marketing Plans Section */}
        <section id="plans" className="space-y-8">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <span className="inline-block px-3.5 py-1 rounded-full bg-[#DCF6E7] text-[#0B733E] text-[11px] font-bold tracking-wider uppercase">
              Agency Marketing Plans
            </span>
            <h2 className="text-3xl font-extrabold text-[#0F2A1D]">Active Growth Roadmap & Next Steps</h2>
            <p className="text-sm text-[#456354]">
              Live marketing plans created by founders and strategists. Any plan added in FounderOS reflects here automatically.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'active', label: 'Active' },
                  { id: 'in_progress', label: 'In Progress' },
                  { id: 'planned', label: 'Planned' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setFilter(tab.id)}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                    filter === tab.id
                      ? 'bg-[#0E8F4E] text-white border-[#0E8F4E]'
                      : 'bg-white text-[#345443] border-[#D4EDE0] hover:border-[#0E8F4E]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl p-4 text-sm text-center">
              Could not reach backend API ({error}). Make sure the FastAPI server is running on port 8000.
            </div>
          )}

          {loading ? (
            <div className="text-center py-12 text-sm text-[#557464]">Loading live marketing plans...</div>
          ) : filteredPlans.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-2xl border border-[#D4EDE0] text-sm text-[#557464]">
              No marketing plans match this filter yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredPlans.map((plan) => {
                const isActive = plan.status === 'active';
                const badgeLabel =
                  plan.status === 'in_progress'
                    ? 'IN PROGRESS'
                    : plan.status === 'planned'
                      ? 'PLANNED'
                      : 'ACTIVE';
                return (
                  <div
                    key={plan.plan_id}
                    className="bg-white rounded-2xl border border-[#A7E3C2] p-6 shadow-sm flex flex-col justify-between space-y-5"
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <button
                          onClick={() => handleStatusCycle(plan)}
                          title="Click to cycle status"
                          className={`px-3 py-1 rounded-full text-[11px] font-bold tracking-wide uppercase ${
                            isActive
                              ? 'bg-[#0E8F4E] text-white'
                              : 'bg-[#DCF6E7] text-[#0B733E]'
                          }`}
                        >
                          {badgeLabel}
                        </button>
                        <span className="text-xs font-medium text-[#557464]">{plan.timeline}</span>
                      </div>

                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#0E8F4E]">
                          {plan.category}
                        </p>
                        <h3 className="text-xl font-bold text-[#0F2A1D] mt-1">{plan.title}</h3>
                      </div>

                      <div className="rounded-xl bg-[#F2FAF5] border border-[#DCF1E4] p-3.5 text-sm text-[#244333]">
                        {plan.summary}
                      </div>

                      {plan.steps.length > 0 && (
                        <div className="space-y-2.5 pt-1">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-[#557464]">
                            What&apos;s Next
                          </p>
                          <ol className="space-y-2">
                            {plan.steps.map((step, idx) => (
                              <li key={idx} className="flex items-start gap-2.5 text-sm text-[#244333]">
                                <span className="w-5 h-5 rounded-full bg-[#DCF6E7] text-[#0B733E] text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                                  {idx + 1}
                                </span>
                                <span>{step}</span>
                              </li>
                            ))}
                          </ol>
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-[#E6F4EC] flex items-center justify-between text-[11px] text-[#557464]">
                      <span>Source: {plan.created_by}</span>
                      <span>Plan #{plan.plan_id}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
