import { AlertTriangle, CheckCircle2, EyeOff, Info } from 'lucide-react';
import {
  ComplianceDecision,
  DECISION_LABELS,
  EvaluatedPerson,
  HELMET_LABELS,
  STRAP_LABELS,
} from '../types/strapsure';

interface PersonCardProps {
  person: EvaluatedPerson;
  sourceImageUrl?: string;
  showChinCrop?: boolean;
  dataSourceLabel?: 'Live AI' | 'Demo Preset';
}

const DECISION_STYLE: Record<
  ComplianceDecision,
  {
    text: string;
    bar: string;
    border: string;
    bg: string;
    Icon: typeof CheckCircle2;
  }
> = {
  CORRECT: {
    text: 'text-emerald-400',
    bar: 'bg-emerald-500',
    border: 'border-emerald-500/35',
    bg: 'bg-emerald-500/10',
    Icon: CheckCircle2,
  },
  NOT_CORRECT: {
    text: 'text-red-400',
    bar: 'bg-red-500',
    border: 'border-red-500/35',
    bg: 'bg-red-500/10',
    Icon: AlertTriangle,
  },
  CANNOT_TELL: {
    text: 'text-amber-400',
    bar: 'bg-amber-500',
    border: 'border-amber-500/35',
    bg: 'bg-amber-500/10',
    Icon: EyeOff,
  },
};

export function PersonCard({
  person,
  sourceImageUrl,
  showChinCrop = false,
  dataSourceLabel,
}: PersonCardProps) {
  const style = DECISION_STYLE[person.decision];
  const Icon = style.Icon;
  const roleLabel = person.role === 'driver' ? 'Driver' : 'Pillion Passenger';

  // Compute CSS zoom/position window to inspect the chin region without storing crops
  const chin = person.chinBbox;
  const chinCenterX = (chin.xmin + chin.xmax) / 20; // %
  const chinCenterY = (chin.ymin + chin.ymax) / 20; // %

  return (
    <div className={`rounded-xl bg-[#111827] border ${style.border} p-5 flex flex-col gap-4`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-xs text-slate-400 flex items-center gap-2">
            <span>{roleLabel}</span>
            {dataSourceLabel && (
              <>
                <span aria-hidden="true">·</span>
                <span className={dataSourceLabel === 'Live AI' ? 'text-[#60A5FA]' : 'text-amber-300'}>
                  {dataSourceLabel}
                </span>
              </>
            )}
          </div>
          <h3 className="font-display text-lg font-semibold text-white mt-0.5">
            {HELMET_LABELS[person.helmetType]}
          </h3>
        </div>

        <div
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono font-semibold whitespace-nowrap shrink-0 ${style.bg} ${style.text}`}
        >
          <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{DECISION_LABELS[person.decision]}</span>
        </div>
      </div>

      {/* Key metrics row (unboxed tabular text) */}
      <div className="grid grid-cols-2 gap-4 pt-3 border-t border-[#1E293B]">
        <div>
          <div className="text-[11px] text-slate-500">Helmet Type</div>
          <div className="text-sm font-medium text-slate-100 mt-0.5">
            {HELMET_LABELS[person.helmetType]}
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-[#1E293B] overflow-hidden">
            <div
              className={`h-full rounded-full ${
                person.helmetType === 'full_face' || person.helmetType === 'open_face'
                  ? 'bg-[#3B82F6]'
                  : 'bg-red-500'
              }`}
              style={{ width: `${Math.round(person.helmetConfidence * 100)}%` }}
            />
          </div>
          <div className="text-[11px] font-mono tabular-nums text-slate-400 mt-1">
            {Math.round(person.helmetConfidence * 100)}% confidence
          </div>
        </div>

        <div>
          <div className="text-[11px] text-slate-500">Chin Strap</div>
          <div
            className={`text-sm font-mono font-semibold mt-0.5 ${
              person.strapStatus === 'fastened'
                ? 'text-emerald-400'
                : person.strapStatus === 'undone'
                  ? 'text-red-400'
                  : 'text-amber-400'
            }`}
          >
            {STRAP_LABELS[person.strapStatus]}
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-[#1E293B] overflow-hidden">
            <div
              className={`h-full rounded-full ${style.bar}`}
              style={{ width: `${Math.round(person.strapConfidence * 100)}%` }}
            />
          </div>
          <div className="text-[11px] font-mono tabular-nums text-slate-400 mt-1">
            {Math.round(person.strapConfidence * 100)}% confidence
          </div>
        </div>
      </div>

      {/* Optional Ephemeral Chin ROI visual preview (zero storage) */}
      {showChinCrop && sourceImageUrl && (
        <div className="flex items-center gap-3 pt-3 border-t border-[#1E293B]">
          <div className="w-24 h-16 rounded-md overflow-hidden border border-[#334155] bg-[#0B1120] shrink-0 relative">
            <img
              src={sourceImageUrl}
              alt={`${roleLabel} chin region preview`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
              style={{
                objectPosition: `${chinCenterX}% ${chinCenterY}%`,
                transform: 'scale(3.4)',
                transformOrigin: `${chinCenterX}% ${chinCenterY}%`,
              }}
            />
          </div>
          <div className="text-xs text-slate-400 leading-relaxed">
            <div className="font-medium text-slate-200 mb-0.5">Chin Strap Inspection Zone</div>
            <span>
              Zoomed transient ROI preview rendered in browser memory only.
              {person.occlusionNote ? ` Obstruction: ${person.occlusionNote}.` : ''}
            </span>
          </div>
        </div>
      )}

      {/* Reasoning */}
      <div className="pt-3 border-t border-[#1E293B] space-y-1.5">
        <div className="text-xs text-slate-300 leading-relaxed">{person.decisionReason}</div>
        <div className="text-xs text-slate-400 leading-relaxed">{person.observation}</div>
      </div>

      <div className="flex items-center gap-1.5 text-[11px] text-slate-500 pt-1">
        <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>No ISI certification claim · No facial recognition stored</span>
      </div>
    </div>
  );
}
