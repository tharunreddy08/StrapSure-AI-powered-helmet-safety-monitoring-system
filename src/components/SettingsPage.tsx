import { useState } from 'react';
import { RotateCcw, ShieldCheck, Trash2 } from 'lucide-react';
import { SITES, SystemSettings } from '../types/strapsure';

interface SettingsPageProps {
  settings: SystemSettings;
  visionConfigured: boolean | null;
  recordCount: number;
  onUpdateSettings: (patch: Partial<SystemSettings>) => void;
  onResetSeedData: () => void;
  onClearAllData: () => void;
}

export function SettingsPage({
  settings,
  visionConfigured,
  recordCount,
  onUpdateSettings,
  onResetSeedData,
  onClearAllData,
}: SettingsPageProps) {
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const flash = (msg: string) => {
    setFeedbackMsg(msg);
    window.setTimeout(() => setFeedbackMsg(null), 2600);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="pb-5 border-b border-[#1E293B] flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-xs text-slate-400">
            Deployment configuration · Stored locally in browser
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white tracking-tight mt-1">
            System Settings & Privacy
          </h1>
        </div>
        {feedbackMsg && (
          <div className="text-xs font-medium text-emerald-400">{feedbackMsg}</div>
        )}
      </div>

      {/* Site & Display Configuration */}
      <div className="rounded-xl bg-[#111827] border border-[#1E293B] p-6 space-y-5">
        <h2 className="font-display text-base font-semibold text-white">
          Site & Roadside Sign Configuration
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1.5 text-xs">
            <span className="text-slate-300 font-medium">Active Pilot Site</span>
            <select
              value={settings.siteId}
              onChange={(e) => {
                const site = SITES.find((s) => s.id === e.target.value);
                if (site) {
                  onUpdateSettings({ siteId: site.id, siteName: site.name });
                  flash('Site updated');
                }
              }}
              className="w-full px-3 py-2.5 rounded-lg bg-[#0B1120] border border-[#1E293B] text-slate-100"
            >
              {SITES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.category})
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5 text-xs">
            <span className="text-slate-300 font-medium">Custom Gate Label</span>
            <input
              type="text"
              value={settings.siteName}
              onChange={(e) => onUpdateSettings({ siteName: e.target.value })}
              className="w-full px-3 py-2.5 rounded-lg bg-[#0B1120] border border-[#1E293B] text-slate-100"
            />
          </label>

          <div className="space-y-1.5 text-xs">
            <div className="text-slate-300 font-medium">Sign Display Language</div>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0B1120] border border-[#1E293B]">
              <button
                type="button"
                onClick={() => onUpdateSettings({ language: 'en' })}
                className={`flex-1 py-2 rounded-md font-medium cursor-pointer ${
                  settings.language === 'en' ? 'bg-[#2563EB] text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ language: 'ta' })}
                className={`flex-1 py-2 rounded-md font-medium font-tamil cursor-pointer ${
                  settings.language === 'ta' ? 'bg-[#2563EB] text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                தமிழ் (Tamil)
              </button>
            </div>
          </div>

          <div className="space-y-1.5 text-xs">
            <div className="text-slate-300 font-medium">Feedback Sign Pilot Mode</div>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0B1120] border border-[#1E293B]">
              <button
                type="button"
                onClick={() => onUpdateSettings({ signMode: 'ON' })}
                className={`flex-1 py-2 rounded-md font-medium cursor-pointer ${
                  settings.signMode === 'ON' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Sign ON
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ signMode: 'OFF' })}
                className={`flex-1 py-2 rounded-md font-medium cursor-pointer ${
                  settings.signMode === 'OFF' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Sign OFF (Baseline)
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Detection & Decision Engine Parameters */}
      <div className="rounded-xl bg-[#111827] border border-[#1E293B] p-6 space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-white">
            Inference & Decision Engine
          </h2>
          <span className="text-xs text-slate-400">
            Server Vision API:{' '}
            <strong className={visionConfigured ? 'text-emerald-400' : 'text-amber-400'}>
              {visionConfigured ? 'Configured' : 'Not configured (Demo available)'}
            </strong>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-1.5 text-xs">
            <div className="text-slate-300 font-medium">Default Detection Mode</div>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0B1120] border border-[#1E293B]">
              <button
                type="button"
                onClick={() => onUpdateSettings({ detectionMode: 'live_ai' })}
                className={`flex-1 py-2 rounded-md font-medium cursor-pointer ${
                  settings.detectionMode === 'live_ai' ? 'bg-[#2563EB] text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Live Vision AI
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ detectionMode: 'demo' })}
                className={`flex-1 py-2 rounded-md font-medium cursor-pointer ${
                  settings.detectionMode === 'demo' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Demo Presets
              </button>
            </div>
          </div>

          <div className="space-y-1.5 text-xs">
            <div className="text-slate-300 font-medium">Webcam Facing Mode</div>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0B1120] border border-[#1E293B]">
              <button
                type="button"
                onClick={() => onUpdateSettings({ cameraFacingMode: 'environment' })}
                className={`flex-1 py-2 rounded-md font-medium cursor-pointer ${
                  settings.cameraFacingMode === 'environment' ? 'bg-[#1E293B] text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Rear / Gate Camera
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ cameraFacingMode: 'user' })}
                className={`flex-1 py-2 rounded-md font-medium cursor-pointer ${
                  settings.cameraFacingMode === 'user' ? 'bg-[#1E293B] text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Front Webcam
              </button>
            </div>
          </div>

          <label className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-300 font-medium">Confidence Threshold</span>
              <span className="font-mono tabular-nums text-[#60A5FA]">
                {Math.round(settings.confidenceThreshold * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={0.95}
              step={0.01}
              value={settings.confidenceThreshold}
              onChange={(e) => onUpdateSettings({ confidenceThreshold: Number(e.target.value) })}
              className="w-full accent-[#3B82F6]"
            />
            <div className="text-[11px] text-slate-500">
              Predictions below this threshold return YELLOW (CANNOT TELL) instead of guessing.
            </div>
          </label>

          <label className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-300 font-medium">Temporal Voting Window</span>
              <span className="font-mono tabular-nums text-[#60A5FA]">
                {(settings.temporalWindowMs / 1000).toFixed(1)} s
              </span>
            </div>
            <input
              type="range"
              min={500}
              max={3000}
              step={100}
              value={settings.temporalWindowMs}
              onChange={(e) => onUpdateSettings({ temporalWindowMs: Number(e.target.value) })}
              className="w-full accent-[#3B82F6]"
            />
            <div className="text-[11px] text-slate-500">
              Rolling aggregation window that stabilizes frame-by-frame predictions.
            </div>
          </label>
        </div>

        <div className="pt-3 border-t border-[#1E293B] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <label className="flex items-center gap-2.5 text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.showBoundingBoxes}
              onChange={(e) => onUpdateSettings({ showBoundingBoxes: e.target.checked })}
              className="accent-[#3B82F6]"
            />
            <span>Show bounding boxes by default</span>
          </label>
          <label className="flex items-center gap-2.5 text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.showChinZoom}
              onChange={(e) => onUpdateSettings({ showChinZoom: e.target.checked })}
              className="accent-[#3B82F6]"
            />
            <span>Show ephemeral chin ROI zoom preview</span>
          </label>
        </div>
      </div>

      {/* Privacy & Ethics Notice */}
      <div className="rounded-xl bg-[#111827] border border-[#1E293B] p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold text-white">
            Privacy-by-Design & Safety Safeguards
          </h2>
        </div>

        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs text-slate-300 leading-relaxed">
          <li>No facial recognition or biometric identity tracking</li>
          <li>No number-plate (ANPR) reading or storage</li>
          <li>No identifiable rider images retained in browser or server</li>
          <li>No automated fines, challans, or punitive enforcement</li>
          <li>No claim of visual ISI, DOT, or ECE mark verification</li>
          <li>Only anonymised aggregate counts stored locally</li>
        </ul>

        <div className="pt-3 border-t border-[#1E293B] space-y-3 text-xs">
          <label className="flex items-center gap-2.5 text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.anonymousLoggingEnabled}
              onChange={(e) => onUpdateSettings({ anonymousLoggingEnabled: e.target.checked })}
              className="accent-[#3B82F6]"
            />
            <span>Record anonymised aggregate counts from analysed frames ({recordCount} stored)</span>
          </label>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                onResetSeedData();
                flash('Sample pilot dataset restored');
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium text-slate-200 bg-[#0B1120] border border-[#334155] hover:border-slate-400 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Restore Sample Dataset
            </button>
            <button
              type="button"
              onClick={() => {
                onClearAllData();
                flash('Anonymised records cleared');
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium text-red-300 bg-red-950/40 border border-red-800/60 hover:bg-red-950/70 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Clear Local Records
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
