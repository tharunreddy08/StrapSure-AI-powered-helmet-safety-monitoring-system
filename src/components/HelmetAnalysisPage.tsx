import { AlertCircle, CheckCircle2, Info, ShieldAlert } from 'lucide-react';
import { DEMO_SCENARIOS } from '../data/demoData';
import {
  AnalysisResult,
  DemoScenario,
  ISI_DISCLAIMER,
  SystemSettings,
} from '../types/strapsure';
import { DetectionOverlay } from './DetectionOverlay';
import { PersonCard } from './PersonCard';

interface HelmetAnalysisPageProps {
  currentAnalysis: AnalysisResult | null;
  settings: SystemSettings;
  onSelectScenario: (scenario: DemoScenario) => void;
  onGoToMonitor: () => void;
}

const HELMET_POLICY = [
  {
    type: 'Full-face Helmet',
    verdict: 'PROTECTIVE',
    verdictClass: 'text-emerald-400',
    note: 'Full cranial and chin bar coverage. Evaluated as CORRECT only when chin strap is confidently FASTENED.',
  },
  {
    type: 'Open-face Helmet',
    verdict: 'PROTECTIVE',
    verdictClass: 'text-emerald-400',
    note: 'Covers top, rear, and ears (3/4 shell). Evaluated as CORRECT only when chin strap is confidently FASTENED.',
  },
  {
    type: 'Cap-type / Half-shell',
    verdict: 'NOT CORRECT',
    verdictClass: 'text-red-400',
    note: 'Shallow novelty cap helmet without ear or lateral protection. Flagged NOT CORRECT under prototype policy.',
  },
  {
    type: 'No Helmet',
    verdict: 'NOT CORRECT',
    verdictClass: 'text-red-400',
    note: 'No protective shell present on rider or pillion head. Flagged immediately as NOT CORRECT.',
  },
];

export function HelmetAnalysisPage({
  currentAnalysis,
  settings,
  onSelectScenario,
  onGoToMonitor,
}: HelmetAnalysisPageProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#1E293B]">
        <div>
          <div className="text-xs text-slate-400 flex flex-wrap items-center gap-2">
            <span>Per-person inspection</span>
            <span aria-hidden="true">·</span>
            <span>
              {currentAnalysis
                ? currentAnalysis.source === 'live_ai'
                  ? 'Live Vision AI result'
                  : 'Demonstration preset result'
                : 'Awaiting frame'}
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white tracking-tight mt-1">
            Helmet & Chin Strap Analysis
          </h1>
        </div>
        <button
          type="button"
          onClick={onGoToMonitor}
          className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Capture New Frame
        </button>
      </div>

      {/* Active frame inspection */}
      {currentAnalysis && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-7 relative aspect-video rounded-xl overflow-hidden bg-[#070B14] border border-[#1E293B]">
            {currentAnalysis.imageUrl ? (
              <img
                src={currentAnalysis.imageUrl}
                alt="Active analysis frame"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-sm text-slate-500">
                Transient webcam frame analysed in memory (image not retained for privacy)
              </div>
            )}
            <DetectionOverlay
              motorcycleBbox={currentAnalysis.motorcycleBbox}
              persons={currentAnalysis.persons}
              visible={Boolean(currentAnalysis.imageUrl)}
              showChinHighlight
            />
          </div>

          <div className="lg:col-span-5 rounded-xl bg-[#111827] border border-[#1E293B] p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <h2 className="font-display text-base font-semibold text-white">
                Scene Classification Summary
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                {currentAnalysis.sceneSummary}
              </p>

              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#1E293B] text-xs tabular-nums">
                <div>
                  <div className="text-slate-500">People Detected</div>
                  <div className="text-base font-mono font-semibold text-white mt-0.5">
                    {currentAnalysis.persons.length}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Lighting</div>
                  <div className="text-base font-medium text-slate-100 capitalize mt-0.5">
                    {currentAnalysis.lightingCondition.replace('_', ' ')}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Confidence Threshold</div>
                  <div className="text-base font-mono font-semibold text-white mt-0.5">
                    {Math.round(settings.confidenceThreshold * 100)}%
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Inference Source</div>
                  <div className="text-base font-medium text-[#60A5FA] mt-0.5">
                    {currentAnalysis.source === 'live_ai' ? 'Live AI' : 'Demo Preset'}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2 pt-3 border-t border-[#1E293B] text-xs text-slate-400">
              <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="leading-relaxed">{ISI_DISCLAIMER}</p>
            </div>
          </div>
        </div>
      )}

      {/* Individual Person Cards */}
      <div className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-white">
          Detected Person Breakdown
        </h2>
        {currentAnalysis && currentAnalysis.persons.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {currentAnalysis.persons.map((p) => (
              <PersonCard
                key={p.id}
                person={p}
                sourceImageUrl={currentAnalysis.imageUrl}
                showChinCrop={Boolean(currentAnalysis.imageUrl)}
                dataSourceLabel={currentAnalysis.source === 'live_ai' ? 'Live AI' : 'Demo Preset'}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-xl bg-[#111827] border border-[#1E293B] p-8 text-center text-sm text-slate-400">
            No person detected in the current frame. Select a sample scenario below or capture a frame from Live Monitoring.
          </div>
        )}
      </div>

      {/* Quick Scenario Switcher */}
      <div className="rounded-xl bg-[#111827] border border-[#1E293B] p-5 space-y-3">
        <div className="text-sm font-semibold text-white">Compare Sample Scenarios</div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {DEMO_SCENARIOS.map((sc) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => onSelectScenario(sc)}
              className="text-left rounded-lg overflow-hidden bg-[#0D1424] border border-[#1E293B] hover:border-[#3B82F6] transition-colors cursor-pointer"
            >
              <div className="aspect-video overflow-hidden">
                <img
                  src={sc.imageUrl}
                  alt={sc.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-2.5 text-xs font-medium text-slate-200 truncate">
                {sc.shortLabel}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Four-category Helmet Classification Criteria */}
      <div className="rounded-xl bg-[#111827] border border-[#1E293B] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-white">
            Helmet Category Safety Criteria (4 Classes)
          </h2>
          <span className="text-xs text-slate-400">Does not verify ISI mark</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {HELMET_POLICY.map((item) => (
            <div
              key={item.type}
              className="rounded-lg bg-[#0D1424] border border-[#1E293B] p-4 flex flex-col gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-white">{item.type}</span>
                {item.verdict === 'PROTECTIVE' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0" aria-hidden="true" />
                )}
              </div>
              <div className={`text-[11px] font-mono font-semibold ${item.verdictClass}`}>
                {item.verdict}
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">{item.note}</p>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs text-amber-200/90 pt-2 border-t border-[#1E293B]">
          <ShieldAlert className="w-4 h-4 shrink-0 text-amber-400" aria-hidden="true" />
          <span>
            Conservative chin strap policy: Whenever strap state is hidden by glare, scarf, visor, or angle, StrapSure reports CANNOT TELL instead of guessing fastened.
          </span>
        </div>
      </div>
    </div>
  );
}
