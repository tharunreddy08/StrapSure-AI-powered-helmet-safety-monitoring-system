import { ArrowUpRight, Camera, Download, MonitorCheck, ShieldAlert } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ComputedAnalytics } from '../engine/decisionEngine';
import {
  AnalysisResult,
  ComplianceDecision,
  DECISION_LABELS,
  DetectionRecord,
  HELMET_LABELS,
  Language,
  NavPage,
  SignMode,
  STRAP_LABELS,
} from '../types/strapsure';
import { LedSafetySign } from './LedSafetySign';
import { PipelineBanner } from './PipelineBanner';

interface OverviewPageProps {
  analytics: ComputedAnalytics;
  recentRecords: DetectionRecord[];
  currentAnalysis: AnalysisResult | null;
  signDecision: ComplianceDecision;
  language: Language;
  signMode: SignMode;
  siteName: string;
  cameraActive: boolean;
  visionConfigured: boolean | null;
  onNavigate: (page: NavPage) => void;
  onToggleLanguage: () => void;
  onExportCsv: () => void;
}

const DECISION_TEXT_COLOR: Record<ComplianceDecision, string> = {
  CORRECT: 'text-emerald-400',
  NOT_CORRECT: 'text-red-400',
  CANNOT_TELL: 'text-amber-400',
};

export function OverviewPage({
  analytics,
  recentRecords,
  currentAnalysis,
  signDecision,
  language,
  signMode,
  siteName,
  cameraActive,
  visionConfigured,
  onNavigate,
  onToggleLanguage,
  onExportCsv,
}: OverviewPageProps) {
  const latestRows = recentRecords.slice(-7).reverse();

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#1E293B]">
        <div>
          <div className="text-xs text-slate-400 flex flex-wrap items-center gap-2">
            <span>{siteName}</span>
            <span aria-hidden="true">·</span>
            <span>Camera: {cameraActive ? 'Streaming live' : 'Standby'}</span>
            <span aria-hidden="true">·</span>
            <span>
              Vision AI:{' '}
              {visionConfigured === true
                ? 'Ready'
                : visionConfigured === false
                  ? 'Demo mode only'
                  : 'Checking'}
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white tracking-tight mt-1">
            Road Safety Overview
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onExportCsv}
            className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium text-slate-200 bg-[#111827] border border-[#1E293B] hover:border-[#334155] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => onNavigate('monitor')}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" aria-hidden="true" />
            Open Live Camera
          </button>
        </div>
      </div>

      {/* Primary KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-[#111827] border border-[#1E293B] p-5">
          <div className="text-xs text-slate-400">Correct-Use Rate</div>
          <div className="font-mono tabular-nums text-3xl font-bold text-emerald-400 mt-1.5">
            {analytics.correctUseRate.toFixed(1)}%
          </div>
          <div className="text-[11px] text-slate-500 mt-1.5 tabular-nums">
            {analytics.correctCount} / {analytics.classifiableCount} classifiable cases
          </div>
        </div>

        <div className="rounded-xl bg-[#111827] border border-[#1E293B] p-5">
          <div className="text-xs text-slate-400">Total People Analysed</div>
          <div className="font-mono tabular-nums text-3xl font-bold text-white mt-1.5">
            {analytics.totalPersons.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 mt-1.5 tabular-nums">
            {analytics.totalDrivers} drivers · {analytics.totalPillions} pillions
          </div>
        </div>

        <div className="rounded-xl bg-[#111827] border border-[#1E293B] p-5">
          <div className="text-xs text-slate-400">Incorrect Usage</div>
          <div className="font-mono tabular-nums text-3xl font-bold text-red-400 mt-1.5">
            {analytics.incorrectCount.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 mt-1.5 tabular-nums">
            {analytics.strapUndonePct.toFixed(1)}% strap undone overall
          </div>
        </div>

        <div className="rounded-xl bg-[#111827] border border-[#1E293B] p-5">
          <div className="text-xs text-slate-400">Cannot Tell (Excluded)</div>
          <div className="font-mono tabular-nums text-3xl font-bold text-amber-400 mt-1.5">
            {analytics.cannotTellCount.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 mt-1.5 tabular-nums">
            {analytics.cannotTellShare.toFixed(1)}% obscured or low confidence
          </div>
        </div>
      </div>

      {/* Main split: Live safety sign preview + Compliance trend */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-5 rounded-xl bg-[#111827] border border-[#1E293B] p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Live Safety Sign Preview
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {currentAnalysis
                  ? `${currentAnalysis.source === 'live_ai' ? 'Updated from live AI frame' : 'Updated from demo preset'} · ${currentAnalysis.persons.length} rider${currentAnalysis.persons.length === 1 ? '' : 's'}`
                  : 'Driven by the temporal decision engine'}
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0B1120] border border-[#1E293B]">
              <button
                type="button"
                onClick={() => language !== 'en' && onToggleLanguage()}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                  language === 'en' ? 'bg-[#1E293B] text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => language !== 'ta' && onToggleLanguage()}
                className={`px-2.5 py-1 rounded text-xs font-medium font-tamil transition-colors cursor-pointer ${
                  language === 'ta' ? 'bg-[#1E293B] text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                தமிழ்
              </button>
            </div>
          </div>

          <LedSafetySign
            decision={signDecision}
            language={language}
            signMode={signMode}
            size="compact"
          />

          <div className="flex items-center justify-between pt-2 border-t border-[#1E293B] text-xs">
            <span className="text-slate-400">
              Sign Mode: <span className="text-slate-200 font-medium">{signMode}</span>
            </span>
            <button
              type="button"
              onClick={() => onNavigate('sign')}
              className="inline-flex items-center gap-1 text-[#60A5FA] hover:text-[#93C5FD] font-medium cursor-pointer"
            >
              <MonitorCheck className="w-3.5 h-3.5" aria-hidden="true" />
              Full LED Display
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="xl:col-span-7 rounded-xl bg-[#111827] border border-[#1E293B] p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                14-Day Correct Helmet Usage Trend
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Days 1–7 baseline (Sign OFF) vs Days 8–14 active feedback pilot (Sign ON)
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="inline-flex items-center gap-1 text-xs text-[#60A5FA] hover:text-[#93C5FD] font-medium cursor-pointer"
            >
              Full Analytics
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="h-60 w-full">
            {analytics.dailyTrends.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-500">
                No anonymised detection records yet. Run a camera check or load sample data.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.dailyTrends} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="overviewRateGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#94A3B8', fontSize: 11 }}
                    axisLine={{ stroke: '#1E293B' }}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fill: '#94A3B8', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      borderColor: '#334155',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: '#F8FAFC',
                    }}
                    formatter={(val: unknown) => [`${val}%`, 'Correct-use rate']}
                  />
                  <Area
                    type="monotone"
                    dataKey="correctRate"
                    stroke="#10B981"
                    strokeWidth={2.2}
                    fillOpacity={1}
                    fill="url(#overviewRateGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Recent anonymised detection table */}
      <div className="rounded-xl bg-[#111827] border border-[#1E293B] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#1E293B] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Recent Anonymised Detection Activity
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Aggregate classification counts only · No images, faces, or license plates retained
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('analysis')}
            className="text-xs text-[#60A5FA] hover:text-[#93C5FD] font-medium cursor-pointer"
          >
            Inspect Active Frame
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#1E293B] text-slate-400">
                <th className="px-5 py-3 font-medium">Time</th>
                <th className="px-4 py-3 font-medium">Site</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Helmet Type</th>
                <th className="px-4 py-3 font-medium">Chin Strap</th>
                <th className="px-4 py-3 font-medium">Decision</th>
                <th className="px-4 py-3 font-medium">Source</th>
                <th className="px-5 py-3 font-medium text-right">Conf.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E293B]/70 tabular-nums">
              {latestRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-8 text-center text-slate-500">
                    No detection records stored. Capture a frame in Live Monitoring to record anonymised counts.
                  </td>
                </tr>
              ) : (
                latestRows.map((row) => (
                  <tr key={row.id} className="hover:bg-[#172033]/60 transition-colors">
                    <td className="px-5 py-3 font-mono text-slate-300 whitespace-nowrap">
                      {new Date(row.timestamp).toLocaleTimeString('en-IN', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="px-4 py-3 text-slate-300 whitespace-nowrap">{row.siteName}</td>
                    <td className="px-4 py-3 text-slate-200 capitalize whitespace-nowrap">{row.role}</td>
                    <td className="px-4 py-3 text-slate-300 whitespace-nowrap">{HELMET_LABELS[row.helmetType]}</td>
                    <td className="px-4 py-3 font-mono text-slate-300 whitespace-nowrap">
                      {STRAP_LABELS[row.strapStatus]}
                    </td>
                    <td className={`px-4 py-3 font-mono font-semibold whitespace-nowrap ${DECISION_TEXT_COLOR[row.decision]}`}>
                      {DECISION_LABELS[row.decision]}
                    </td>
                    <td className="px-4 py-3 text-slate-400 whitespace-nowrap">
                      {row.source === 'live_ai' ? 'Live AI' : 'Demo'}
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-slate-300 whitespace-nowrap">
                      {Math.round(row.confidence * 100)}%
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modular Architecture & Privacy strip */}
      <PipelineBanner />

      <div className="flex items-start gap-2.5 px-4 py-3 rounded-lg bg-[#0D1424] border border-[#1E293B] text-xs text-slate-400">
        <ShieldAlert className="w-4 h-4 text-[#60A5FA] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">
          Prototype analytics include clearly labelled demonstration baseline records alongside any live AI camera captures you run. StrapSure performs no facial recognition, no number-plate reading, no automated fines, and makes no claim of visual ISI certification mark verification.
        </p>
      </div>
    </div>
  );
}
