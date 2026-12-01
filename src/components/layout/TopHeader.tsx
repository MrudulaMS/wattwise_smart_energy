import { useState } from 'react';
import { Bell, CalendarDays, Home, Menu, Search, X } from 'lucide-react';
import type { NavPage, ProfileData, RecommendationData } from '../../types/energy';

interface TopHeaderProps {
  profile: ProfileData | null;
  recommendations: RecommendationData[];
  onOpenMobileMenu: () => void;
  onNavigate: (page: NavPage) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
}

export function TopHeader({
  profile,
  recommendations,
  onOpenMobileMenu,
  onNavigate,
  searchQuery,
  onSearchChange,
}: TopHeaderProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const formattedDate = new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  return (
    <header className="sticky top-0 z-20 border-b border-[#E6E3DC]/90 bg-[#F6F5F1]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex items-start gap-3 sm:items-center">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="mt-0.5 flex h-10 w-10 items-center justify-center rounded-xl border border-[#E2DFD7] bg-white text-[#1C1F1D] shadow-xs hover:bg-[#FAF9F6] lg:hidden"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-xl font-semibold tracking-tight text-[#1C1F1D] sm:text-2xl">
                Good evening, welcome home.
              </h1>
              <span className="hidden sm:inline-flex items-center rounded-full bg-[#EBF2ED] px-2.5 py-0.5 text-[11px] font-medium text-[#376345]">
                Live Database Sync
              </span>
            </div>
            <p className="mt-0.5 text-sm text-[#616762]">
              Monitor your home&apos;s energy consumption in real time.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          {/* Household Profile Badge */}
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="flex items-center gap-2 rounded-xl border border-[#E2DFD7] bg-white px-3 py-2 text-xs font-medium text-[#1C1F1D] shadow-xs transition hover:border-[#CBC6BA] sm:text-sm"
            title="Edit household tariff and member settings"
          >
            <Home className="h-4 w-4 text-[#4A7C59]" />
            <span>
              {profile?.display_name ? `${profile.display_name}'s Home` : 'My Home'}
            </span>
            <span className="text-[#787E79]">
              • ₹{(profile?.default_rate_per_unit ?? 7.8).toFixed(1)}/kWh
            </span>
          </button>

          {/* Date Chip */}
          <div className="hidden md:flex items-center gap-2 rounded-xl border border-[#E2DFD7] bg-white px-3 py-2 text-xs font-medium text-[#4F5550] shadow-xs">
            <CalendarDays className="h-3.5 w-3.5 text-[#4A7C59]" />
            <span>{formattedDate}</span>
          </div>

          {/* Search Toggle / Input */}
          <div className="relative">
            {searchOpen ? (
              <div className="flex items-center gap-1.5 rounded-xl border border-[#4A7C59]/40 bg-white px-3 py-1.5 shadow-sm">
                <Search className="h-4 w-4 text-[#4A7C59]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Filter appliances..."
                  autoFocus
                  className="w-36 bg-transparent text-xs text-[#1C1F1D] placeholder:text-[#8B908C] focus:outline-none sm:w-44 sm:text-sm"
                />
                <button
                  type="button"
                  onClick={() => {
                    onSearchChange('');
                    setSearchOpen(false);
                  }}
                  className="rounded-lg p-0.5 text-[#777D78] hover:bg-[#F3F1EB] hover:text-[#1C1F1D]"
                  aria-label="Close search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(true);
                  setNotificationsOpen(false);
                }}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2DFD7] bg-white text-[#4F5550] shadow-xs transition hover:border-[#CBC6BA] hover:text-[#1C1F1D]"
                aria-label="Search appliances"
                title="Search appliances"
              >
                <Search className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Notification Bell */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setNotificationsOpen((prev) => !prev)}
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2DFD7] bg-white text-[#4F5550] shadow-xs transition hover:border-[#CBC6BA] hover:text-[#1C1F1D]"
              aria-label="Notifications"
              title="Energy insights"
            >
              <Bell className="h-4 w-4" />
              {recommendations.length > 0 && (
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#4A7C59] ring-2 ring-white" />
              )}
            </button>

            {notificationsOpen && (
              <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-[#E6E3DC] bg-white p-3.5 shadow-lg z-40">
                <div className="flex items-center justify-between pb-2.5 border-b border-[#EFECE6]">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#5B615C]">
                    Rule-Based Insights
                  </span>
                  <button
                    type="button"
                    onClick={() => setNotificationsOpen(false)}
                    className="text-xs text-[#6B716C] hover:text-[#1C1F1D]"
                  >
                    Close
                  </button>
                </div>
                <div className="mt-2.5 space-y-2.5">
                  {recommendations.slice(0, 3).map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl bg-[#FAF9F6] p-2.5 border border-[#EFECE6]"
                    >
                      <p className="text-xs font-semibold text-[#1C1F1D]">{item.title}</p>
                      <p className="mt-1 text-xs leading-relaxed text-[#616762]">
                        {item.description}
                      </p>
                    </div>
                  ))}
                  {recommendations.length === 0 && (
                    <p className="text-xs text-[#6B716C] py-2">
                      Add rooms, appliances, or readings to unlock tailored insights.
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setNotificationsOpen(false);
                    onNavigate('predictor');
                  }}
                  className="mt-3 w-full rounded-xl bg-[#EBF2ED] py-2 text-xs font-semibold text-[#2E5439] transition hover:bg-[#DCE9DF]"
                >
                  Estimate Next Month&apos;s Bill →
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
