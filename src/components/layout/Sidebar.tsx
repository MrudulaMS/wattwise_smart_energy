import {
  BarChart3,
  Calculator,
  Cpu,
  History,
  LayoutDashboard,
  LogOut,
  Settings,
  X,
  Zap,
} from 'lucide-react';
import type { NavPage, ProfileData } from '../../types/energy';

interface SidebarProps {
  activePage: NavPage;
  onSelectPage: (page: NavPage) => void;
  onReturnWelcome?: () => void;
  onSignOut: () => void;
  profile: ProfileData | null;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: NavPage; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'analytics', label: 'Energy Analytics', icon: BarChart3 },
  { id: 'predictor', label: 'Bill Predictor', icon: Calculator },
  { id: 'appliances', label: 'Appliance Tracker', icon: Cpu },
  { id: 'history', label: 'History', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  activePage,
  onSelectPage,
  onReturnWelcome,
  onSignOut,
  profile,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleNavClick = (page: NavPage) => {
    onSelectPage(page);
    onCloseMobile();
  };

  const displayName = profile?.display_name || 'Homeowner';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'WW';

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#FAF9F6] border-r border-[#E6E3DC] px-4 py-6">
      <div>
        {/* Brand Logo */}
        <div className="flex items-center justify-between px-2 pb-6">
          <button
            type="button"
            onClick={() => {
              if (onReturnWelcome) {
                onReturnWelcome();
                onCloseMobile();
              } else {
                handleNavClick('dashboard');
              }
            }}
            title="Return to Welcome Home screen"
            className="flex items-center gap-3 text-left group"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#4A7C59] text-white shadow-sm transition-transform group-hover:scale-105">
              <Zap className="h-5 w-5" />
            </div>
            <div>
              <span className="font-display text-lg font-bold tracking-tight text-[#1C1F1D] block leading-none">
                WattWise
              </span>
              <span className="text-[11px] font-medium text-[#6B716C] mt-1 block">
                Smart Energy Monitor
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-xl p-1.5 text-[#5E645F] hover:bg-[#EFECE6] lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Nav Links */}
        <nav className="space-y-1.5" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-[#EBF2ED] text-[#2B5237] shadow-[inset_0_0_0_1px_rgba(74,124,89,0.18)]'
                    : 'text-[#5A605B] hover:bg-[#EFECE6]/80 hover:text-[#1C1F1D]'
                }`}
              >
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 ${
                    isActive ? 'text-[#4A7C59]' : 'text-[#737974]'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Profile Card + Sign Out */}
      <div className="space-y-3 pt-4 border-t border-[#E6E3DC]">
        <div className="rounded-2xl bg-[#F1EFE9] px-3 py-2.5">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#4A7C59]" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#4A7C59]">
              Connected Account
            </span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-[#656B66]">
            Data synced with FastAPI backend. Default tariff: ₹
            {(profile?.default_rate_per_unit ?? 7.8).toFixed(2)}/kWh.
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-2xl px-2 py-1.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#DCE7DF] text-xs font-semibold text-[#2E5439]">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#1C1F1D]">{displayName}</p>
              <p className="truncate text-xs text-[#6B716C]">
                {profile?.email || `${profile?.household_members ?? 1} member(s)`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onSignOut}
            title="Sign out"
            aria-label="Sign out"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#E2DFD7] bg-white text-[#5E645F] transition hover:bg-[#FAF0E6] hover:text-[#9A5B25]"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-[#1C1F1D]/25 backdrop-blur-[2px] transition-opacity"
            onClick={onCloseMobile}
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-72 max-w-[82vw] shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
