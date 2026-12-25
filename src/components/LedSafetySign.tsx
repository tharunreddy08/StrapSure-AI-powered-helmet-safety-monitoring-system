import { AlertTriangle, CheckCircle2, EyeOff, Power } from 'lucide-react';
import {
  ComplianceDecision,
  DECISION_LABELS,
  Language,
  SIGN_MESSAGES,
  SignMode,
} from '../types/strapsure';

interface LedSafetySignProps {
  decision: ComplianceDecision;
  language: Language;
  signMode: SignMode;
  size?: 'compact' | 'large';
  reason?: string;
}

const THEME: Record<
  ComplianceDecision,
  {
    textClass: string;
    glowClass: string;
    borderColor: string;
    iconColor: string;
    statusBg: string;
    Icon: typeof CheckCircle2;
  }
> = {
  CORRECT: {
    textClass: 'text-[#4ADE80]',
    glowClass: 'led-glow-green',
    borderColor: 'border-[#166534]',
    iconColor: 'text-[#4ADE80]',
    statusBg: 'bg-[#052E16]/70',
    Icon: CheckCircle2,
  },
  NOT_CORRECT: {
    textClass: 'text-[#F87171]',
    glowClass: 'led-glow-red',
    borderColor: 'border-[#991B1B]',
    iconColor: 'text-[#F87171]',
    statusBg: 'bg-[#450A0A]/70',
    Icon: AlertTriangle,
  },
  CANNOT_TELL: {
    textClass: 'text-[#FBBF24]',
    glowClass: 'led-glow-amber',
    borderColor: 'border-[#92400E]',
    iconColor: 'text-[#FBBF24]',
    statusBg: 'bg-[#451A03]/70',
    Icon: EyeOff,
  },
};

export function LedSafetySign({
  decision,
  language,
  signMode,
  size = 'compact',
  reason,
}: LedSafetySignProps) {
  const isCompact = size === 'compact';
  const theme = THEME[decision];
  const msg = SIGN_MESSAGES[decision];
  const Icon = theme.Icon;

  const isOff = signMode === 'OFF';

  return (
    <div
      className={`rounded-xl bg-[#0C1017] border-2 ${
        isOff ? 'border-[#1E293B]' : 'border-[#273244]'
      } p-2.5 shadow-lg`}
    >
      {/* Metallic outer bezel with subtle mounting corner screws */}
      <div className="relative rounded-lg bg-[#05070B] border border-[#1F2937] overflow-hidden">
        {/* Corner hardware fasteners */}
        <span className="absolute top-2 left-2 w-1.5 h-1.5 rounded-full bg-[#334155]" aria-hidden="true" />
        <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-[#334155]" aria-hidden="true" />
        <span className="absolute bottom-2 left-2 w-1.5 h-1.5 rounded-full bg-[#334155]" aria-hidden="true" />
        <span className="absolute bottom-2 right-2 w-1.5 h-1.5 rounded-full bg-[#334155]" aria-hidden="true" />

        {/* LED Dot-Matrix Panel */}
        <div
          className={`relative led-matrix-surface ${
            isCompact ? 'px-5 py-5' : 'px-8 py-12 md:py-16'
          } flex flex-col items-center justify-center text-center`}
        >
          {/* Dot-matrix pixel mask overlay */}
          <div className="pointer-events-none absolute inset-0 led-pixel-mask opacity-60" aria-hidden="true" />

          {isOff ? (
            <div className="relative z-10 flex flex-col items-center gap-2 py-2">
              <Power className={`${isCompact ? 'w-6 h-6' : 'w-10 h-10'} text-slate-600`} />
              <div
                className={`font-mono font-semibold tracking-widest text-slate-600 ${
                  isCompact ? 'text-sm' : 'text-xl md:text-2xl'
                }`}
              >
                DISPLAY OFF — BASELINE MODE
              </div>
              <div className="text-xs text-slate-600 max-w-md">
                Detection logging remains active silently for Sign ON vs Sign OFF pilot evaluation.
              </div>
            </div>
          ) : (
            <div className="relative z-10 flex flex-col items-center gap-3 w-full">
              <div className="flex items-center gap-2.5">
                <Icon
                  className={`${isCompact ? 'w-5 h-5' : 'w-8 h-8'} ${theme.iconColor} shrink-0`}
                  aria-hidden="true"
                />
                <span
                  className={`font-mono font-semibold tracking-[0.18em] ${
                    isCompact ? 'text-[11px]' : 'text-sm'
                  } ${theme.textClass}`}
                >
                  {DECISION_LABELS[decision]}
                </span>
              </div>

              <div
                className={`font-bold leading-snug tracking-wide ${
                  language === 'ta' ? 'font-tamil' : 'font-mono'
                } ${theme.textClass} ${theme.glowClass} ${
                  isCompact
                    ? language === 'ta'
                      ? 'text-lg'
                      : 'text-xl sm:text-2xl'
                    : language === 'ta'
                      ? 'text-2xl sm:text-4xl md:text-5xl'
                      : 'text-3xl sm:text-5xl md:text-6xl'
                }`}
              >
                {language === 'ta' ? msg.ta : msg.en}
              </div>

              {/* Quiet secondary translation line */}
              <div
                className={`${
                  language === 'ta' ? 'font-mono' : 'font-tamil'
                } text-slate-400/85 ${isCompact ? 'text-xs' : 'text-sm md:text-base'}`}
              >
                {language === 'ta' ? msg.en : msg.ta}
              </div>

              {!isCompact && (
                <div className="mt-2 pt-3 border-t border-white/10 text-xs sm:text-sm text-slate-300/90 max-w-xl">
                  {reason || (language === 'ta' ? msg.subTa : msg.subEn)}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Subtle mounting bezel caption */}
      <div className="flex items-center justify-between px-2 pt-2 text-[11px] text-slate-500 font-mono tabular-nums">
        <span>STRAPSURE LED-P4 MATRIX</span>
        <span>{isOff ? 'OUTPUT MUTED (PILOT OFF)' : language === 'ta' ? 'TAMIL + EN' : 'ENGLISH + TA'}</span>
      </div>
    </div>
  );
}
