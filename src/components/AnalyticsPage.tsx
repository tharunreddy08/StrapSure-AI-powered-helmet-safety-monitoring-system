import { useMemo, useState } from 'react';
import { Download, Power } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { computeAnalytics } from '../engine/decisionEngine';
import { DetectionRecord, SITES, SignMode } from '../types/strapsure';

interface AnalyticsPageProps {
  records: DetectionRecord[];
  signMode: SignMode;
  onSetSignMode: (mode: SignMode) => void;
  onExportCsv: (filtered: DetectionRecord[]) => void;
}

export function AnalyticsPage({
  records,
  signMode,
  onSetSignMode,
  onExportCsv,
}: AnalyticsPageProps) {
  const [siteFilter, setSiteFilter] = useState<string>('all');
  const [rangeDays, setRangeDays] = useState<number>(14);

  const filteredRecords = useMemo(() => {
    const cutoff = new Date();
    cutoff.setHours(0, 0, 0, 0);
    cutoff.setDate(cutoff.getDate() - (rangeDays - 1));
    const cutoffStr = cutoff.toISOString().slice(0, 10);

    return records.filter((r) => {
      if (siteFilter !== 'all' && r.siteId !== siteFilter) return false;
      if (r.date < cutoffStr) return false;
      return true;
    });
  }, [records, siteFilter, rangeDays]);

  const stats = useMemo(() => computeAnalytics(filteredRecords), [filteredRecords]);

  const strapPieData = [
    { name: 'Fastened', value: stats.strapFastenedCount, color: '#10B981' },
    { name: 'Undone', value: stats.strapUndoneCount, color: '#EF4444' },
    { name: 'Not Visible', value: stats.strapNotVisibleCount, color: '#F59E0B' },
  ];

  const signDelta =
    stats.signComparison.length === 2
      ? Number((stats.signComparison[1].correctRate - stats.signComparison[0].correctRate).toFixed(1))
      : 0;

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#1E293B]">
        <div>
          <div className="text-xs text-slate-400">
            Anonymised aggregate statistics · Demonstration baseline + live AI captures
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white tracking-tight mt-1">
            Road Safety Analytics & Pilot Reports
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by site"
            value={siteFilter}
            onChange={(e) => setSiteFilter(e.target.value)}
            className="px-3 py-2 rounded-lg text-xs bg-[#111827] border border-[#1E293B] text-slate-200 cursor-pointer"
          >
            <option value="all">All Pilot Sites</option>
            {SITES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by date range"
            value={rangeDays}
            onChange={(e) => setRangeDays(Number(e.target.value))}
            className="px-3 py-2 rounded-lg text-xs bg-[#111827] border border-[#1E293B] text-slate-200 cursor-pointer"
          >
            <option value={7}>Last 7 Days</option>
            <option value={14}>Last 14 Days</option>
            <option value={30}>Last 30 Days</option>
          </select>

          <button
            type="button"
            onClick={() => onSetSignMode(signMode === 'ON' ? 'OFF' : 'ON')}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border cursor-pointer whitespace-nowrap shrink-0 ${
              signMode === 'ON'
                ? 'bg-emerald-600/20 border-emerald-500/40 text-emerald-300'
                : 'bg-[#111827] border-[#334155] text-slate-300'
            }`}
          >
            <Power className="w-3.5 h-3.5" aria-hidden="true" />
            Live Sign: {signMode}
          </button>

          <button
            type="button"
            onClick={() => onExportCsv(filteredRecords)}
            disabled={filteredRecords.length === 0}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Exact formula transparency banner */}
      <div className="rounded-xl bg-[#0D1424] border border-[#1E293B] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="font-mono text-slate-300">
          Correct-use rate = (Correct Cases / Total Classifiable Cases) × 100
        </div>
        <div className="text-slate-400 tabular-nums">
          = ({stats.correctCount} / {stats.classifiableCount}) × 100 ={' '}
          <strong className="text-emerald-400 font-mono">{stats.correctUseRate.toFixed(1)}%</strong>
          <span className="mx-2" aria-hidden="true">·</span>
          Cannot-tell ({stats.cannotTellCount}) excluded from denominator
        </div>
      </div>

      {/* KPI Metrics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Total Drivers', value: stats.totalDrivers, color: 'text-white' },
          { label: 'Total Pillions', value: stats.totalPillions, color: 'text-white' },
          { label: 'Correct', value: stats.correctCount, color: 'text-emerald-400' },
          { label: 'Incorrect', value: stats.incorrectCount, color: 'text-red-400' },
          { label: 'Cannot Tell', value: stats.cannotTellCount, color: 'text-amber-400' },
          {
            label: 'Strap Fastened',
            value: `${stats.strapFastenedPct.toFixed(1)}%`,
            color: 'text-[#60A5FA]',
          },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-xl bg-[#111827] border border-[#1E293B] p-4">
            <div className="text-[11px] text-slate-400">{kpi.label}</div>
            <div className={`font-mono tabular-nums text-2xl font-bold mt-1 ${kpi.color}`}>
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {/* Chart Row 1: Daily Trend + Sign ON vs Sign OFF Comparison */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 rounded-xl bg-[#111827] border border-[#1E293B] p-5">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-white">
              Daily Compliance Rate Trend
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Tracks correct helmet & fastened strap rate among classifiable observations
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.dailyTrends} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={{ stroke: '#1E293B' }} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}%`} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F8FAFC',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="correctRate"
                  name="Correct-use %"
                  stroke="#10B981"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: '#10B981' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-5 rounded-xl bg-[#111827] border border-[#1E293B] p-5 flex flex-col justify-between">
          <div className="mb-4 flex items-baseline justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Sign ON vs Sign OFF Pilot
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Effect of active LED feedback on correct helmet usage
              </p>
            </div>
            <span className={`font-mono text-sm font-semibold tabular-nums ${signDelta >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              {signDelta >= 0 ? `+${signDelta}` : signDelta} pp
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.signComparison} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis dataKey="mode" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={{ stroke: '#1E293B' }} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}%`} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F8FAFC',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', color: '#94A3B8' }} />
                <Bar dataKey="correctRate" name="Correct-use %" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="strapFastenedPct" name="Strap Fastened %" fill="#10B981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Chart Row 2: Helmet Distribution + Strap Breakdown + Driver vs Pillion */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Helmet Type Distribution */}
        <div className="rounded-xl bg-[#111827] border border-[#1E293B] p-5">
          <h2 className="font-display text-base font-semibold text-white mb-1">
            Helmet Type Distribution
          </h2>
          <p className="text-xs text-slate-400 mb-4">Four classification categories</p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={stats.helmetDistribution}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" horizontal={false} />
                <XAxis type="number" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={{ stroke: '#1E293B' }} tickLine={false} />
                <YAxis type="category" dataKey="label" width={118} tick={{ fill: '#CBD5E1', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F8FAFC',
                  }}
                />
                <Bar dataKey="count" name="Observations" radius={[0, 4, 4, 0]}>
                  {stats.helmetDistribution.map((entry) => (
                    <Cell key={entry.type} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chin Strap Status Breakdown */}
        <div className="rounded-xl bg-[#111827] border border-[#1E293B] p-5">
          <h2 className="font-display text-base font-semibold text-white mb-1">
            Chin Strap Status Breakdown
          </h2>
          <p className="text-xs text-slate-400 mb-4">
            Fastened {stats.strapFastenedPct}% · Undone {stats.strapUndonePct}% · Hidden {stats.strapNotVisiblePct}%
          </p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={strapPieData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={48}
                  outerRadius={78}
                  paddingAngle={2}
                >
                  {strapPieData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F8FAFC',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', color: '#94A3B8' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Driver vs Pillion Comparison */}
        <div className="rounded-xl bg-[#111827] border border-[#1E293B] p-5">
          <h2 className="font-display text-base font-semibold text-white mb-1">
            Driver vs Pillion Compliance
          </h2>
          <p className="text-xs text-slate-400 mb-4">Separate per-role classification counts</p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.roleComparison} margin={{ top: 4, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis dataKey="role" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={{ stroke: '#1E293B' }} tickLine={false} />
                <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F8FAFC',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', color: '#94A3B8' }} />
                <Bar dataKey="correct" name="Correct" fill="#10B981" stackId="a" />
                <Bar dataKey="incorrect" name="Incorrect" fill="#EF4444" stackId="a" />
                <Bar dataKey="cannotTell" name="Cannot Tell" fill="#F59E0B" stackId="a" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
