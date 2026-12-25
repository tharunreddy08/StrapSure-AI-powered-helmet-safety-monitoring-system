import { AlertTriangle, CheckCircle2, EyeOff, Power } from 'lucide-react';
import {
  AnalysisResult,
  ComplianceDecision,
  Language,
  SIGN_MESSAGES,
  SignMode,
} from '../types/strapsure';
import { LedSafetySign } from './LedSafetySign';

interface DigitalSignPageProps {
  liveDecision: ComplianceDecision;
  previewOverride: ComplianceDecision | null;
  onSetPreviewOverride: (override: ComplianceDecision | null) => void;
  language: Language;
  onSetLanguage: (lang: Language) => void;
  signMode: SignMode;
  onSetSignMode: (mode: SignMode) => void;
  siteName: string;
  currentAnalysis: AnalysisResult | null;
}

export function DigitalSignPage({
  liveDecision,
  previewOverride,
  onSetPreviewOverride,
  language,
  onSetLanguage,
  signMode,
  onSetSignMode,
  siteName,
  currentAnalysis,
}: DigitalSignPageProps) {
  const activeDecision = previewOverride ?? liveDecision;

  const activeReason = previewOverride
    ? 'Manual jury preview active — select "Sync Live Decision" to return to automatic engine output.'
    : currentAnalysis?.sceneReason;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#1E293B]">
        <div>
          <div className="text-xs text-slate-400 flex flex-wrap items-center gap-2">
            <span>{siteName}</span>
            <span aria-hidden="true">·</span>
            <span>{previewOverride ? 'Manual preview override' : 'Synced to live decision engine'}</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white tracking-tight mt-1">
            Roadside Digital Safety Sign
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {/* English / Tamil toggle */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0D1424] border border-[#1E293B]">
            <button
              type="button"
              onClick={() => onSetLanguage('en')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                language === 'en' ? 'bg-[#2563EB] text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onSetLanguage('ta')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium font-tamil transition-colors cursor-pointer ${
                language === 'ta' ? 'bg-[#2563EB] text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              தமிழ்
            </button>
          </div>

          {/* Sign ON / OFF Pilot switch */}
          <button
            type="button"
            onClick={() => onSetSignMode(signMode === 'ON' ? 'OFF' : 'ON')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              signMode === 'ON'
                ? 'bg-emerald-600/20 border-emerald-500/40 text-emerald-300'
                : 'bg-[#111827] border-[#334155] text-slate-300 hover:text-white'
            }`}
          >
            <Power className="w-3.5 h-3.5" aria-hidden="true" />
            {signMode === 'ON' ? 'Sign ON' : 'Sign OFF (Baseline)'}
          </button>
        </div>
      </div>

      {/* Large Roadside Gantry Display */}
      <div className="rounded-2xl bg-gradient-to-b from-[#0E1628] to-[#080C15] border border-[#1E293B] p-6 sm:p-10">
        <div className="max-w-4xl mx-auto">
          <LedSafetySign
            decision={activeDecision}
            language={language}
            signMode={signMode}
            size="large"
            reason={activeReason}
          />
          {/* Steel gantry mounting posts */}
          <div className="flex justify-around px-16 sm:px-28" aria-hidden="true">
            <div className="w-4 h-12 bg-gradient-to-r from-[#1E293B] via-[#334155] to-[#1E293B] border-x border-[#0F172A]" />
            <div className="w-4 h-12 bg-gradient-to-r from-[#1E293B] via-[#334155] to-[#1E293B] border-x border-[#0F172A]" />
          </div>
          <div className="h-3 rounded-sm bg-[#161F30] border border-[#1E293B] flex items-center justify-center text-[10px] font-mono text-slate-500">
            RIDER APPROACH VIEW · GATE ENTRY WARNING ZONE (~8–12m BEFORE BARRIER)
          </div>
        </div>
      </div>

      {/* State Preview Controls */}
      <div className="rounded-xl bg-[#111827] border border-[#1E293B] p-5 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Test Sign States
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Demonstrate all three roadside sign states or sync directly to the live decision engine
            </p>
          </div>
          {previewOverride && (
            <button
              type="button"
              onClick={() => onSetPreviewOverride(null)}
              className="text-xs font-medium text-[#60A5FA] hover:text-[#93C5FD] cursor-pointer"
            >
              Sync Live Decision
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => onSetPreviewOverride(null)}
            className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
              previewOverride === null
                ? 'bg-[#172542] border-[#3B82F6] text-white'
                : 'bg-[#0D1424] border-[#1E293B] text-slate-300 hover:border-[#334155]'
            }`}
          >
            <div className="text-xs font-semibold">Auto (Live Engine)</div>
            <div className="text-[11px] text-slate-400 mt-1">
              Current vote: {liveDecision.replace('_', ' ')}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSetPreviewOverride('CORRECT')}
            className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
              previewOverride === 'CORRECT'
                ? 'bg-emerald-950/60 border-emerald-500 text-emerald-100'
                : 'bg-[#0D1424] border-[#1E293B] text-slate-300 hover:border-emerald-700'
            }`}
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              GREEN · CORRECT
            </div>
            <div className="text-[11px] text-slate-400 mt-1 truncate">
              {SIGN_MESSAGES.CORRECT.en}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSetPreviewOverride('NOT_CORRECT')}
            className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
              previewOverride === 'NOT_CORRECT'
                ? 'bg-red-950/60 border-red-500 text-red-100'
                : 'bg-[#0D1424] border-[#1E293B] text-slate-300 hover:border-red-700'
            }`}
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold text-red-400">
              <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
              RED · NOT CORRECT
            </div>
            <div className="text-[11px] text-slate-400 mt-1 truncate">
              {SIGN_MESSAGES.NOT_CORRECT.en}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSetPreviewOverride('CANNOT_TELL')}
            className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
              previewOverride === 'CANNOT_TELL'
                ? 'bg-amber-950/60 border-amber-500 text-amber-100'
                : 'bg-[#0D1424] border-[#1E293B] text-slate-300 hover:border-amber-700'
            }`}
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-400">
              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
              YELLOW · CANNOT TELL
            </div>
            <div className="text-[11px] text-slate-400 mt-1 truncate">
              {SIGN_MESSAGES.CANNOT_TELL.en}
            </div>
          </button>
        </div>
      </div>

      {/* Bilingual Message Table */}
      <div className="rounded-xl bg-[#111827] border border-[#1E293B] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#1E293B]">
          <h2 className="font-display text-base font-semibold text-white">
            Bilingual Roadside Message Matrix
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#1E293B] text-slate-400">
                <th className="px-5 py-3 font-medium">Decision Outcome</th>
                <th className="px-4 py-3 font-medium">Trigger Condition</th>
                <th className="px-4 py-3 font-medium">English Display</th>
                <th className="px-5 py-3 font-medium">Tamil Display (தமிழ்)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E293B]/70">
              <tr>
                <td className="px-5 py-3.5 font-mono font-semibold text-emerald-400 whitespace-nowrap">
                  GREEN · CORRECT
                </td>
                <td className="px-4 py-3.5 text-slate-300">
                  Full-face or open-face helmet + strap confidently fastened
                </td>
                <td className="px-4 py-3.5 font-mono text-white whitespace-nowrap">
                  {SIGN_MESSAGES.CORRECT.en}
                </td>
                <td className="px-5 py-3.5 font-tamil text-white whitespace-nowrap">
                  {SIGN_MESSAGES.CORRECT.ta}
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3.5 font-mono font-semibold text-red-400 whitespace-nowrap">
                  RED · NOT CORRECT
                </td>
                <td className="px-4 py-3.5 text-slate-300">
                  No helmet, cap-type half-shell helmet, or strap confidently undone
                </td>
                <td className="px-4 py-3.5 font-mono text-white whitespace-nowrap">
                  {SIGN_MESSAGES.NOT_CORRECT.en}
                </td>
                <td className="px-5 py-3.5 font-tamil text-white whitespace-nowrap">
                  {SIGN_MESSAGES.NOT_CORRECT.ta}
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3.5 font-mono font-semibold text-amber-400 whitespace-nowrap">
                  YELLOW · CANNOT TELL
                </td>
                <td className="px-4 py-3.5 text-slate-300">
                  Strap hidden by glare/scarf/angle or confidence below threshold
                </td>
                <td className="px-4 py-3.5 font-mono text-white whitespace-nowrap">
                  {SIGN_MESSAGES.CANNOT_TELL.en}
                </td>
                <td className="px-5 py-3.5 font-tamil text-white whitespace-nowrap">
                  {SIGN_MESSAGES.CANNOT_TELL.ta}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
