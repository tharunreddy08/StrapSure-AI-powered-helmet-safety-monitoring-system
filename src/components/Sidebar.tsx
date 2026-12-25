import {
  BarChart3,
  Camera,
  LayoutDashboard,
  Menu,
  MonitorCheck,
  ScanFace,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Language, NavPage, SignMode } from '../types/strapsure';

interface SidebarProps {
  activePage: NavPage;
  onSelectPage: (page: NavPage) => void;
  cameraActive: boolean;
  signMode: SignMode;
  language: Language;
  siteName: string;
  mobileOpen: boolean;
  onToggleMobile: (open: boolean) => void;
}

const NAV_ITEMS: Array<{
  id: NavPage;
  label: string;
  labelTa: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', labelTa: 'மேலோட்டம்', icon: LayoutDashboard },
  { id: 'monitor', label: 'Live Monitoring', labelTa: 'நேரலை கண்காணிப்பு', icon: Camera },
  { id: 'analysis', label: 'Helmet Analysis', labelTa: 'தலைக்கவச ஆய்வு', icon: ScanFace },
  { id: 'sign', label: 'Digital Safety Sign', labelTa: 'டிஜிட்டல் அறிவிப்பு', icon: MonitorCheck },
  { id: 'analytics', label: 'Analytics & Reports', labelTa: 'புள்ளிவிவரம்', icon: BarChart3 },
  { id: 'settings', label: 'System Settings', labelTa: 'அமைப்புகள்', icon: Settings },
];

export function Sidebar({
  activePage,
  onSelectPage,
  cameraActive,
  signMode,
  language,
  siteName,
  mobileOpen,
  onToggleMobile,
}: SidebarProps) {
  const handleSelect = (id: NavPage) => {
    onSelectPage(id);
    onToggleMobile(false);
  };

  return (
    <>
      {/* Mobile compact top bar */}
      <div className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-[#0B1120]/95 backdrop-blur border-b border-[#1E293B]">
        <button
          type="button"
          onClick={() => handleSelect('overview')}
          className="flex items-center gap-2.5 text-left"
        >
          <ShieldCheck className="w-5 h-5 text-[#3B82F6] shrink-0" aria-hidden="true" />
          <span className="font-display font-semibold text-base tracking-tight text-white whitespace-nowrap">
            StrapSure
          </span>
        </button>
        <button
          type="button"
          onClick={() => onToggleMobile(!mobileOpen)}
          aria-label="Toggle navigation menu"
          className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-[#1E293B] transition-colors"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/60"
          onClick={() => onToggleMobile(false)}
          aria-hidden="true"
        />
      )}

      {/* Fixed desktop rail / slide-over mobile drawer */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 shrink-0 bg-[#0D1424] border-r border-[#1E293B] flex flex-col justify-between transition-transform duration-200 ease-out ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          <div className="px-5 py-5 border-b border-[#1E293B] flex items-center justify-between">
            <button
              type="button"
              onClick={() => handleSelect('overview')}
              className="flex items-center gap-2.5 text-left group"
            >
              <div className="w-9 h-9 rounded-lg bg-[#172033] border border-[#2A3A57] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5 text-[#3B82F6]" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="font-display text-lg font-semibold tracking-tight text-white leading-tight whitespace-nowrap">
                  StrapSure
                </div>
                <div className="text-[11px] text-slate-400 truncate">
                  Team Void Breakers
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => onToggleMobile(false)}
              className="lg:hidden p-1.5 rounded-md text-slate-400 hover:text-white"
              aria-label="Close navigation menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="px-3 py-4 space-y-1" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#172542] text-white border border-[#2B4370]'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-[#131C2F] border border-transparent'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#60A5FA]' : 'text-slate-500'}`}
                    aria-hidden="true"
                  />
                  <span className={language === 'ta' ? 'font-tamil text-[13px]' : ''}>
                    {language === 'ta' ? item.labelTa : item.label}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer context block (real live state only) */}
        <div className="px-4 py-4 border-t border-[#1E293B] space-y-2.5 text-xs">
          <div className="text-slate-400 truncate" title={siteName}>
            {siteName}
          </div>
          <div className="flex items-center justify-between text-slate-300 tabular-nums">
            <span className="text-slate-500">Camera</span>
            <span className="flex items-center gap-1.5 font-medium">
              {cameraActive && (
                <span
                  className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"
                  aria-hidden="true"
                />
              )}
              <span className={cameraActive ? 'text-emerald-400' : 'text-slate-400'}>
                {cameraActive ? 'Streaming' : 'Standby'}
              </span>
            </span>
          </div>
          <div className="flex items-center justify-between text-slate-300">
            <span className="text-slate-500">Roadside Sign</span>
            <span className={signMode === 'ON' ? 'text-[#60A5FA] font-medium' : 'text-amber-400 font-medium'}>
              {signMode === 'ON' ? 'Active (ON)' : 'Baseline (OFF)'}
            </span>
          </div>
          <div className="pt-2 border-t border-[#1E293B]/80 text-[11px] text-slate-500 leading-relaxed">
            IIT Madras Road Safety Hackathon 2027 · Theme 2
          </div>
        </div>
      </aside>
    </>
  );
}
