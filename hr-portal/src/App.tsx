import { useEffect, useState } from 'react';
import { Bell, Briefcase, CalendarCheck, CheckCircle2, Circle, Plus, UserCheck, UserPlus, Users } from 'lucide-react';

interface ChecklistItem {
  step: string;
  done: boolean;
}

interface OnboardingRecord {
  onboarding_id: number;
  employee_name: string;
  email: string;
  role: string;
  department: string;
  joining_date: string;
  status: string;
  checklist: ChecklistItem[];
  created_by: string;
}

interface JobRequirement {
  job_id: number;
  title: string;
  skills: string;
  experience: string;
  salary_budget: number;
  location: string;
  status: string;
}

interface CandidateItem {
  candidate_id: number;
  name: string;
  email: string;
  skills: string;
  experience: number;
  expected_salary: number;
  match_score: number;
  status: string;
}

interface EmployeeItem {
  employee_id: number;
  name: string;
  role: string;
  department: string;
}

interface HRNotification {
  notification_id: number;
  title: string;
  message: string;
  skill_filter: string;
  is_read: boolean;
  created_at: string | null;
  matching_candidates: CandidateItem[];
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

export default function App() {
  const [tab, setTab] = useState<'onboarding' | 'requirements' | 'candidates'>('onboarding');
  const [onboarding, setOnboarding] = useState<OnboardingRecord[]>([]);
  const [jobs, setJobs] = useState<JobRequirement[]>([]);
  const [candidates, setCandidates] = useState<CandidateItem[]>([]);
  const [employees, setEmployees] = useState<EmployeeItem[]>([]);
  const [notifications, setNotifications] = useState<HRNotification[]>([]);
  const [showAlerts, setShowAlerts] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // New Onboarding Form
  const [showOnboardForm, setShowOnboardForm] = useState(false);
  const [empName, setEmpName] = useState('');
  const [empEmail, setEmpEmail] = useState('');
  const [empRole, setEmpRole] = useState('');
  const [empDept, setEmpDept] = useState('Engineering');
  const [empDate, setEmpDate] = useState('2026-01-15');

  // New Requirement Form
  const [showReqForm, setShowReqForm] = useState(false);
  const [reqTitle, setReqTitle] = useState('');
  const [reqSkills, setReqSkills] = useState('');
  const [reqExp, setReqExp] = useState('2-4 years');
  const [reqBudget, setReqBudget] = useState('75000');
  const [reqLoc, setReqLoc] = useState('Hyderabad');

  // Candidate Apply / Fill Details Form (when clicking a developer role card)
  const [selectedJob, setSelectedJob] = useState<JobRequirement | null>(null);
  const [candName, setCandName] = useState('');
  const [candEmail, setCandEmail] = useState('');
  const [candPhone, setCandPhone] = useState('');
  const [candSkills, setCandSkills] = useState('');
  const [candExp, setCandExp] = useState('2');
  const [candSalary, setCandSalary] = useState('60000');
  const [candLocation, setCandLocation] = useState('Hyderabad');
  const [candResume, setCandResume] = useState('');
  const [applyNotice, setApplyNotice] = useState<string | null>(null);

  const fetchOverview = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/hr/overview`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setOnboarding(data.onboarding || []);
      setJobs(data.jobs || []);
      setCandidates(data.candidates || []);
      setEmployees(data.employees || []);
      setNotifications(data.notifications || []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to connect to backend');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
    const timer = setInterval(fetchOverview, 5000);
    return () => clearInterval(timer);
  }, []);

  const toggleChecklistStep = async (rec: OnboardingRecord, idx: number) => {
    const updated = rec.checklist.map((item, i) => (i === idx ? { ...item, done: !item.done } : item));
    try {
      const res = await fetch(`${API_BASE}/api/hr/onboarding/${rec.onboarding_id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ checklist: updated }),
      });
      if (res.ok) fetchOverview();
    } catch {
      // ignore transient error
    }
  };

  const handleCreateOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!empName.trim() || !empEmail.trim() || !empRole.trim()) return;
    const res = await fetch(`${API_BASE}/api/hr/onboarding`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        employee_name: empName,
        email: empEmail,
        role: empRole,
        department: empDept,
        joining_date: empDate,
      }),
    });
    if (res.ok) {
      setEmpName('');
      setEmpEmail('');
      setEmpRole('');
      setShowOnboardForm(false);
      fetchOverview();
    }
  };

  const handleCreateRequirement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqTitle.trim() || !reqSkills.trim()) return;
    const res = await fetch(`${API_BASE}/api/hr/requirements`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: reqTitle,
        skills: reqSkills,
        experience: reqExp,
        salary_budget: Number(reqBudget) || 70000,
        location: reqLoc,
      }),
    });
    if (res.ok) {
      setReqTitle('');
      setReqSkills('');
      setShowReqForm(false);
      fetchOverview();
    }
  };

  const toggleJobStatus = async (job: JobRequirement) => {
    const next = job.status === 'open' ? 'closed' : 'open';
    const res = await fetch(`${API_BASE}/api/hr/requirements/${job.job_id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: next }),
    });
    if (res.ok) fetchOverview();
  };

  const markNotificationRead = async (notificationId: number) => {
    const res = await fetch(`${API_BASE}/api/hr/notifications/${notificationId}/read`, { method: 'POST' });
    if (res.ok) fetchOverview();
  };

  const scheduleInterview = async (candidateId: number) => {
    const res = await fetch(`${API_BASE}/api/hr/candidates/${candidateId}/schedule-interview`, { method: 'POST' });
    if (res.ok) fetchOverview();
  };

  const handleOpenApply = (job: JobRequirement) => {
    setSelectedJob(job);
    setCandSkills(job.skills);
    setCandSalary(String(job.salary_budget || 60000));
    setCandLocation(job.location || 'Hyderabad');
    setApplyNotice(null);
  };

  const handleApplyCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJob || !candName.trim() || !candEmail.trim() || !candSkills.trim()) return;
    const res = await fetch(`${API_BASE}/api/hr/candidates`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: candName,
        email: candEmail,
        phone: candPhone,
        skills: candSkills,
        experience: Number(candExp) || 2,
        expected_salary: Number(candSalary) || 60000,
        location: candLocation,
        resume: candResume,
        role_title: selectedJob.title,
        required_skills: selectedJob.skills,
      }),
    });
    if (res.ok) {
      const created = await res.json();
      setApplyNotice(`✅ Application submitted for ${selectedJob.title}! (${created.name} • ${created.match_score}% match)`);
      setCandName('');
      setCandEmail('');
      setCandPhone('');
      setCandResume('');
      setSelectedJob(null);
      fetchOverview();
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="min-h-screen bg-[#F6F8FC] text-[#111827]">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-white border-b border-[#E5EAF2]">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#4F46E5] text-white font-bold text-sm flex items-center justify-center shadow-sm">
              HR
            </div>
            <div>
              <h1 className="text-base font-bold text-[#111827] leading-tight">PeopleOS HR Portal</h1>
              <p className="text-xs text-[#6B7280]">Onboarding &amp; Hiring Requirements</p>
            </div>
          </div>

          <button
            onClick={() => setShowAlerts((v) => !v)}
            className="relative inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#EEF2FF] text-[#4338CA] text-xs font-semibold border border-[#C7D2FE] hover:bg-[#E0E7FF] transition-colors"
          >
            <Bell className="w-4 h-4" />
            <span>Founder Alerts</span>
            {unreadCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-[#EF4444] text-white text-[10px] font-bold leading-none">
                {unreadCount}
              </span>
            )}
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8 space-y-6">
        {/* Founder Hiring Notifications Drawer */}
        {showAlerts && (
          <div className="bg-white rounded-2xl border border-[#C7D2FE] p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-[#E5EAF2] pb-3">
              <div>
                <h2 className="text-sm font-bold text-[#111827]">Founder Hiring Notifications &amp; Matched Candidates</h2>
                <p className="text-xs text-[#6B7280]">Auto-fetched from FounderOS requests so HR can schedule next-round interviews.</p>
              </div>
              <button onClick={() => setShowAlerts(false)} className="text-xs font-semibold text-[#6B7280] hover:text-[#111827]">
                Close
              </button>
            </div>

            {notifications.length === 0 ? (
              <p className="text-xs text-[#6B7280] py-4 text-center">No founder hiring notifications yet. Ask FounderOS to hire developers to see live alerts here.</p>
            ) : (
              <div className="space-y-4">
                {notifications.map((n) => (
                  <div key={n.notification_id} className={`rounded-xl border p-4 space-y-3 ${n.is_read ? 'bg-[#F9FAFB] border-[#E5EAF2]' : 'bg-[#EEF2FF]/50 border-[#C7D2FE]'}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-[#111827]">{n.title}</span>
                          {!n.is_read && (
                            <span className="px-2 py-0.5 rounded-full bg-[#4F46E5] text-white text-[10px] font-bold">NEW</span>
                          )}
                        </div>
                        <p className="text-xs text-[#4B5563] mt-1">{n.message}</p>
                      </div>
                      {!n.is_read && (
                        <button
                          onClick={() => markNotificationRead(n.notification_id)}
                          className="text-[11px] font-semibold text-[#4F46E5] hover:underline shrink-0"
                        >
                          Mark read
                        </button>
                      )}
                    </div>

                    {n.matching_candidates.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#4338CA]">
                          Matching {n.skill_filter || ''} Candidates for Next Round
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                          {n.matching_candidates.map((c) => (
                            <div key={c.candidate_id} className="bg-white rounded-lg border border-[#E5EAF2] p-3 flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-[#111827] truncate">{c.name} ({c.match_score}% match)</p>
                                <p className="text-[11px] text-[#6B7280] truncate">{c.skills} • {c.experience} yrs</p>
                              </div>
                              {c.status === 'interviewed' ? (
                                <span className="px-2.5 py-1 rounded-lg bg-[#ECFDF5] text-[#047857] text-[10px] font-bold shrink-0">
                                  Interview Scheduled
                                </span>
                              ) : (
                                <button
                                  onClick={() => scheduleInterview(c.candidate_id)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#4F46E5] text-white text-[10px] font-semibold hover:bg-[#4338CA] shrink-0"
                                >
                                  <CalendarCheck className="w-3 h-3" />
                                  Schedule Interview
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        {/* KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Active Onboardings', value: onboarding.length, icon: UserPlus, color: 'text-[#4F46E5] bg-[#EEF2FF]' },
            { label: 'Open Requirements', value: jobs.filter((j) => j.status === 'open').length, icon: Briefcase, color: 'text-[#059669] bg-[#ECFDF5]' },
            { label: 'Top Candidates', value: candidates.length, icon: UserCheck, color: 'text-[#D97706] bg-[#FFFBEB]' },
            { label: 'Active Team', value: employees.length, icon: Users, color: 'text-[#2563EB] bg-[#EFF6FF]' },
          ].map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div key={kpi.label} className="bg-white rounded-2xl border border-[#E5EAF2] p-5 flex items-center gap-3.5 shadow-sm">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${kpi.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">{kpi.label}</p>
                  <p className="text-2xl font-extrabold text-[#111827]">{kpi.value}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Navigation Tabs & Quick Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {(
              [
                { id: 'onboarding', label: 'Onboarding System' },
                { id: 'requirements', label: 'Hiring Requirements' },
                { id: 'candidates', label: 'Candidate Pipeline' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                  tab === t.id
                    ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                    : 'bg-white text-[#374151] border-[#E5EAF2] hover:border-[#818CF8]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setTab('onboarding');
                setShowOnboardForm((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#4F46E5] text-white hover:bg-[#4338CA]"
            >
              <Plus className="w-3.5 h-3.5" />
              Onboard New Hire
            </button>
            <button
              onClick={() => {
                setTab('requirements');
                setShowReqForm((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white text-[#4F46E5] border border-[#C7D2FE] hover:bg-[#EEF2FF]"
            >
              <Plus className="w-3.5 h-3.5" />
              Post Requirement
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl p-4 text-sm">
            Could not reach backend API ({error}). Make sure FastAPI is running on port 8000.
          </div>
        )}

        {loading ? (
          <div className="text-center py-12 text-sm text-[#6B7280]">Loading HR Portal data...</div>
        ) : (
          <>
            {/* ONBOARDING TAB */}
            {tab === 'onboarding' && (
              <div className="space-y-5">
                {showOnboardForm && (
                  <form onSubmit={handleCreateOnboarding} className="bg-white rounded-2xl border border-[#C7D2FE] p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end shadow-sm">
                    <div>
                      <label className="text-[11px] font-semibold text-[#4B5563] block mb-1">Full Name</label>
                      <input value={empName} onChange={(e) => setEmpName(e.target.value)} placeholder="e.g. Priya Verma" className="w-full px-3 py-2 text-xs border border-[#D1D5DB] rounded-lg" required />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-[#4B5563] block mb-1">Email</label>
                      <input type="email" value={empEmail} onChange={(e) => setEmpEmail(e.target.value)} placeholder="priya@mano.ai" className="w-full px-3 py-2 text-xs border border-[#D1D5DB] rounded-lg" required />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-[#4B5563] block mb-1">Role</label>
                      <input value={empRole} onChange={(e) => setEmpRole(e.target.value)} placeholder="Backend Engineer" className="w-full px-3 py-2 text-xs border border-[#D1D5DB] rounded-lg" required />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-[#4B5563] block mb-1">Department &amp; Join Date</label>
                      <div className="flex gap-1.5">
                        <input value={empDept} onChange={(e) => setEmpDept(e.target.value)} className="w-1/2 px-2.5 py-2 text-xs border border-[#D1D5DB] rounded-lg" />
                        <input type="date" value={empDate} onChange={(e) => setEmpDate(e.target.value)} className="w-1/2 px-2 py-2 text-xs border border-[#D1D5DB] rounded-lg" />
                      </div>
                    </div>
                    <button type="submit" className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#4F46E5] text-white hover:bg-[#4338CA]">
                      Start Onboarding
                    </button>
                  </form>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {onboarding.map((rec) => {
                    const doneCount = rec.checklist.filter((c) => c.done).length;
                    const pct = rec.checklist.length > 0 ? Math.round((doneCount / rec.checklist.length) * 100) : 0;
                    return (
                      <div key={rec.onboarding_id} className="bg-white rounded-2xl border border-[#E5EAF2] p-5 shadow-sm flex flex-col justify-between space-y-4">
                        <div className="space-y-3">
                          <div className="flex items-start justify-between">
                            <div>
                              <h3 className="text-base font-bold text-[#111827]">{rec.employee_name}</h3>
                              <p className="text-xs text-[#4F46E5] font-semibold">{rec.role} • {rec.department}</p>
                              <p className="text-[11px] text-[#6B7280] mt-0.5">{rec.email} • Joins {rec.joining_date}</p>
                            </div>
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                              rec.status === 'completed'
                                ? 'bg-[#ECFDF5] text-[#047857]'
                                : 'bg-[#EEF2FF] text-[#4338CA]'
                            }`}>
                              {rec.status.replace('_', ' ')}
                            </span>
                          </div>

                          <div>
                            <div className="flex justify-between text-[11px] text-[#6B7280] mb-1">
                              <span>Onboarding Progress</span>
                              <span className="font-semibold text-[#111827]">{pct}%</span>
                            </div>
                            <div className="h-2 bg-[#EEF2FF] rounded-full overflow-hidden">
                              <div className="h-full bg-[#4F46E5] transition-all" style={{ width: `${pct}%` }} />
                            </div>
                          </div>

                          <div className="space-y-2 pt-1">
                            {rec.checklist.map((item, idx) => (
                              <button
                                key={idx}
                                onClick={() => toggleChecklistStep(rec, idx)}
                                className="w-full flex items-center gap-2.5 text-left text-xs p-2 rounded-lg hover:bg-[#F6F8FC] transition-colors"
                              >
                                {item.done ? (
                                  <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
                                ) : (
                                  <Circle className="w-4 h-4 text-[#9CA3AF] shrink-0" />
                                )}
                                <span className={item.done ? 'line-through text-[#6B7280]' : 'text-[#111827] font-medium'}>
                                  {item.step}
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="pt-3 border-t border-[#F3F4F6] text-[11px] text-[#6B7280] flex justify-between">
                          <span>Added by {rec.created_by}</span>
                          <span>#{rec.onboarding_id}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* HIRING REQUIREMENTS TAB */}
            {tab === 'requirements' && (
              <div className="space-y-5">
                {applyNotice && (
                  <div className="px-4 py-3 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-semibold text-[#047857] flex items-center justify-between">
                    <span>{applyNotice}</span>
                    <button onClick={() => setApplyNotice(null)} className="font-bold ml-4">✕</button>
                  </div>
                )}

                {selectedJob && (
                  <form onSubmit={handleApplyCandidate} className="bg-white rounded-2xl border-2 border-[#4F46E5] p-6 shadow-sm space-y-4">
                    <div className="flex items-center justify-between border-b border-[#E5EAF2] pb-3">
                      <div>
                        <h3 className="text-sm font-bold text-[#111827]">
                          Fill Details for {selectedJob.title}
                        </h3>
                        <p className="text-xs text-[#6B7280]">
                          Required: {selectedJob.skills} • Budget: ₹{selectedJob.salary_budget.toLocaleString()}/mo ({selectedJob.location})
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedJob(null)}
                        className="text-xs font-semibold text-[#6B7280] hover:text-[#111827]"
                      >
                        Cancel
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="text-[11px] font-semibold text-[#4B5563] block mb-1">Full Name</label>
                        <input value={candName} onChange={(e) => setCandName(e.target.value)} placeholder="e.g. Karthik Rao" className="w-full px-3 py-2 text-xs border border-[#D1D5DB] rounded-lg" required />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-[#4B5563] block mb-1">Email</label>
                        <input type="email" value={candEmail} onChange={(e) => setCandEmail(e.target.value)} placeholder="karthik@example.com" className="w-full px-3 py-2 text-xs border border-[#D1D5DB] rounded-lg" required />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-[#4B5563] block mb-1">Phone</label>
                        <input value={candPhone} onChange={(e) => setCandPhone(e.target.value)} placeholder="+91 98765 43210" className="w-full px-3 py-2 text-xs border border-[#D1D5DB] rounded-lg" />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-[#4B5563] block mb-1">Skills</label>
                        <input value={candSkills} onChange={(e) => setCandSkills(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#D1D5DB] rounded-lg" required />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-[#4B5563] block mb-1">Experience (yrs) &amp; Expected (₹)</label>
                        <div className="flex gap-1.5">
                          <input type="number" step="0.5" value={candExp} onChange={(e) => setCandExp(e.target.value)} className="w-1/3 px-2.5 py-2 text-xs border border-[#D1D5DB] rounded-lg" />
                          <input type="number" value={candSalary} onChange={(e) => setCandSalary(e.target.value)} className="w-2/3 px-2.5 py-2 text-xs border border-[#D1D5DB] rounded-lg" />
                        </div>
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-[#4B5563] block mb-1">Location</label>
                        <input value={candLocation} onChange={(e) => setCandLocation(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#D1D5DB] rounded-lg" />
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-[#4B5563] block mb-1">Resume / Portfolio Summary</label>
                      <textarea
                        rows={2}
                        value={candResume}
                        onChange={(e) => setCandResume(e.target.value)}
                        placeholder="Brief summary of projects, GitHub/portfolio link, or key achievements..."
                        className="w-full px-3 py-2 text-xs border border-[#D1D5DB] rounded-lg"
                      />
                    </div>

                    <div className="flex justify-end">
                      <button type="submit" className="px-5 py-2 rounded-lg text-xs font-semibold bg-[#4F46E5] text-white hover:bg-[#4338CA]">
                        Submit Application
                      </button>
                    </div>
                  </form>
                )}

                {showReqForm && (
                  <form onSubmit={handleCreateRequirement} className="bg-white rounded-2xl border border-[#C7D2FE] p-5 grid grid-cols-1 sm:grid-cols-6 gap-3 items-end shadow-sm">
                    <div>
                      <label className="text-[11px] font-semibold text-[#4B5563] block mb-1">Role Title</label>
                      <input value={reqTitle} onChange={(e) => setReqTitle(e.target.value)} placeholder="Senior FastAPI Dev" className="w-full px-3 py-2 text-xs border border-[#D1D5DB] rounded-lg" required />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-[11px] font-semibold text-[#4B5563] block mb-1">Required Skills</label>
                      <input value={reqSkills} onChange={(e) => setReqSkills(e.target.value)} placeholder="Python, FastAPI, PostgreSQL" className="w-full px-3 py-2 text-xs border border-[#D1D5DB] rounded-lg" required />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-[#4B5563] block mb-1">Experience</label>
                      <input value={reqExp} onChange={(e) => setReqExp(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#D1D5DB] rounded-lg" />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-[#4B5563] block mb-1">Budget (₹/mo) &amp; City</label>
                      <div className="flex gap-1.5">
                        <input type="number" value={reqBudget} onChange={(e) => setReqBudget(e.target.value)} className="w-1/2 px-2 py-2 text-xs border border-[#D1D5DB] rounded-lg" />
                        <input value={reqLoc} onChange={(e) => setReqLoc(e.target.value)} className="w-1/2 px-2 py-2 text-xs border border-[#D1D5DB] rounded-lg" />
                      </div>
                    </div>
                    <button type="submit" className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#4F46E5] text-white hover:bg-[#4338CA]">
                      Save Role
                    </button>
                  </form>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {jobs.map((job) => (
                    <div
                      key={job.job_id}
                      onClick={() => handleOpenApply(job)}
                      className="bg-white rounded-2xl border border-[#E5EAF2] hover:border-[#4F46E5] p-5 shadow-sm flex flex-col justify-between space-y-4 cursor-pointer transition-all"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-base font-bold text-[#111827]">{job.title}</h3>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleJobStatus(job);
                            }}
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                              job.status === 'open'
                                ? 'bg-[#ECFDF5] text-[#047857]'
                                : 'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {job.status}
                          </button>
                        </div>
                        <p className="text-xs text-[#6B7280] mt-2">{job.skills}</p>
                      </div>
                      <div className="pt-3 border-t border-[#F3F4F6] flex items-center justify-between text-xs text-[#4B5563]">
                        <span>{job.experience} • {job.location}</span>
                        <span className="font-bold text-[#111827]">₹{job.salary_budget.toLocaleString()}/mo</span>
                      </div>
                      <div className="text-[11px] font-semibold text-[#4F46E5]">
                        Click to fill candidate details →
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* CANDIDATES TAB */}
            {tab === 'candidates' && (
              <div className="bg-white rounded-2xl border border-[#E5EAF2] p-5 shadow-sm overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E5EAF2] text-[11px] uppercase tracking-wider text-[#6B7280]">
                      <th className="py-2.5 pr-4">Candidate</th>
                      <th className="py-2.5 pr-4">Skills</th>
                      <th className="py-2.5 pr-4">Exp</th>
                      <th className="py-2.5 pr-4">Expected</th>
                      <th className="py-2.5 pr-4">Match</th>
                      <th className="py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {candidates.map((c) => (
                      <tr key={c.candidate_id} className="border-b border-[#F3F4F6] hover:bg-[#F9FAFB]">
                        <td className="py-2.5 pr-4">
                          <p className="font-bold text-[#111827]">{c.name}</p>
                          <p className="text-[11px] text-[#6B7280]">{c.email}</p>
                        </td>
                        <td className="py-2.5 pr-4 max-w-xs truncate text-[#4B5563]">{c.skills}</td>
                        <td className="py-2.5 pr-4">{c.experience} yrs</td>
                        <td className="py-2.5 pr-4">₹{c.expected_salary.toLocaleString()}</td>
                        <td className="py-2.5 pr-4 font-bold text-[#4F46E5]">{c.match_score}%</td>
                        <td className="py-2.5">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#EEF2FF] text-[#4338CA]">
                            {c.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
