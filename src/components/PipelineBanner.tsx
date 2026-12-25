import { ArrowRight } from 'lucide-react';

const STAGES = [
  { title: 'Camera Input', note: 'Webcam / Gate / Video' },
  { title: 'Vehicle & Person', note: 'Driver vs Pillion ID' },
  { title: 'Head & Chin ROI', note: 'Pose-guided crop' },
  { title: 'Dual Classifiers', note: 'Helmet type + Strap' },
  { title: 'Temporal Voting', note: '1s stability window' },
  { title: 'Decision & Sign', note: 'Green / Red / Yellow' },
];

export function PipelineBanner() {
  return (
    <div className="rounded-xl bg-[#111827] border border-[#1E293B] p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
        <h2 className="font-display text-base font-semibold text-white">
          Modular Inference Pipeline
        </h2>
        <span className="text-xs text-slate-400">
          Browser vision prototype · Drop-in ready for Python / PyTorch / YOLO backend
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2.5">
        {STAGES.map((stage, idx) => (
          <div
            key={stage.title}
            className="relative flex flex-col justify-center rounded-lg bg-[#0D1424] border border-[#1E293B] px-3 py-2.5"
          >
            <div className="text-[11px] font-mono tabular-nums text-[#60A5FA]">
              0{idx + 1}
            </div>
            <div className="text-xs font-semibold text-slate-100 mt-0.5 whitespace-nowrap truncate">
              {stage.title}
            </div>
            <div className="text-[11px] text-slate-400 truncate mt-0.5">
              {stage.note}
            </div>
            {idx < STAGES.length - 1 && (
              <ArrowRight
                className="hidden xl:block absolute -right-2.5 top-1/2 -translate-y-1/2 z-10 w-3.5 h-3.5 text-slate-600"
                aria-hidden="true"
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
