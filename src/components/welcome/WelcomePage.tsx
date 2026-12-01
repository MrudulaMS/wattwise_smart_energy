import { ArrowRight, Calculator, Home, Leaf, Sparkles, Zap } from 'lucide-react';
import { DemoBadge } from '../common/DemoBadge';

interface WelcomePageProps {
  onEnterDashboard: () => void;
  onOpenPredictor: () => void;
}

export function WelcomePage({
  onEnterDashboard,
  onOpenPredictor,
}: WelcomePageProps) {
  return (
    <div className="min-h-screen bg-[#F6F5F1] text-[#1C1F1D] flex flex-col justify-between">
      {/* Minimal Top Bar */}
      <header className="mx-auto flex w-full max-w-[1320px] items-center justify-between px-5 py-6 sm:px-8 lg:px-12">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#4A7C59] text-white shadow-sm">
            <Zap className="h-5 w-5" />
          </div>
          <div>
            <span className="font-display text-xl font-bold tracking-tight text-[#1C1F1D] block leading-none">
              WattWise
            </span>
            <span className="mt-1 block text-xs font-medium text-[#666C67]">
              Electricity Bill Predictor
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <DemoBadge label="College DTI Prototype" />
        </div>
      </header>

      {/* Main Centered Welcome Hero */}
      <main className="mx-auto flex w-full max-w-[1320px] flex-1 items-center px-5 py-6 sm:px-8 lg:px-12 lg:py-10">
        <div className="grid w-full grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Editorial Intro */}
          <div className="space-y-6 lg:col-span-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#DCE5DE] bg-[#EBF2ED] px-3.5 py-1.5 text-xs font-semibold text-[#2E5439]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Smart Home Energy Companion</span>
            </div>

            <div className="space-y-3">
              <p className="font-display text-sm font-semibold uppercase tracking-[0.16em] text-[#4A7C59]">
                WattWise
              </p>
              <h1 className="font-display text-4xl font-bold tracking-tight text-[#1C1F1D] sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
                Welcome home.
              </h1>
              <p className="max-w-lg text-base leading-relaxed text-[#5C625D] sm:text-lg">
                Monitor simulated room-by-room electricity usage, explore smart appliance controls, and predict your monthly bill with clarity.
              </p>
            </div>

            {/* Primary & Secondary Actions */}
            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={onEnterDashboard}
                className="inline-flex items-center justify-center gap-2.5 rounded-2xl bg-[#4A7C59] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#3C6849] hover:-translate-y-0.5"
              >
                <span>Enter Dashboard</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onOpenPredictor}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#DDD9CF] bg-white px-5 py-3.5 text-sm font-semibold text-[#1C1F1D] shadow-2xs transition hover:border-[#C9C4B8] hover:bg-[#FAF9F6]"
              >
                <Calculator className="h-4 w-4 text-[#4A7C59]" />
                <span>Predict My Bill</span>
              </button>
            </div>

            {/* Clean Highlight Chips */}
            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[#E6E3DC]">
              <div className="rounded-2xl bg-white/80 border border-[#E8E5DD] p-3">
                <Home className="h-4 w-4 text-[#4A7C59]" />
                <p className="mt-1.5 text-xs font-semibold text-[#1C1F1D]">4 Smart Rooms</p>
                <p className="text-[11px] text-[#6B716C]">Interactive view</p>
              </div>
              <div className="rounded-2xl bg-white/80 border border-[#E8E5DD] p-3">
                <Zap className="h-4 w-4 text-[#4A7C59]" />
                <p className="mt-1.5 text-xs font-semibold text-[#1C1F1D]">6+ Appliances</p>
                <p className="text-[11px] text-[#6B716C]">Demo toggles</p>
              </div>
              <div className="rounded-2xl bg-white/80 border border-[#E8E5DD] p-3">
                <Leaf className="h-4 w-4 text-[#4A7C59]" />
                <p className="mt-1.5 text-xs font-semibold text-[#1C1F1D]">Bill Forecast</p>
                <p className="text-[11px] text-[#6B716C]">₹ tariff model</p>
              </div>
            </div>
          </div>

          {/* Right Elegant Home Photo Card */}
          <div className="lg:col-span-7">
            <div className="relative overflow-hidden rounded-[28px] border border-[#E4E0D7] bg-[#EAE7DF] shadow-[0_20px_50px_rgba(28,31,29,0.08)]">
              <img
                src="/images/welcome-home.jpg"
                alt="Modern warm-minimalist smart home exterior"
                className="h-[320px] w-full object-cover sm:h-[420px] lg:h-[490px]"
              />

              {/* Soft gradient for bottom badge legibility */}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1C1F1D]/45 via-transparent to-transparent" />

              {/* Top-left subtle glass badge */}
              <div className="absolute left-4 top-4 flex items-center gap-2.5 rounded-full border border-white/50 bg-white/85 px-3.5 py-1.5 shadow-sm backdrop-blur-md">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#4A7C59] text-white">
                  <Zap className="h-3.5 w-3.5" />
                </span>
                <span className="text-xs font-semibold text-[#1C1F1D]">
                  WattWise Smart Home
                </span>
              </div>

              {/* Bottom glass summary strip */}
              <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/45 bg-white/88 px-4 py-3 shadow-sm backdrop-blur-md sm:inset-x-5 sm:bottom-5">
                <div>
                  <p className="text-[11px] font-medium text-[#646A65]">
                    Personal Energy Workspace
                  </p>
                  <p className="font-display text-sm font-semibold text-[#1C1F1D] sm:text-base">
                    Track rooms, appliances, readings &amp; monthly bills
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EBF2ED] px-3 py-1 text-xs font-semibold text-[#2E5439]">
                  <Leaf className="h-3.5 w-3.5" />
                  PostgreSQL Ready
                </span>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Clean Footer */}
      <footer className="mx-auto flex w-full max-w-[1320px] flex-col gap-1 px-5 py-5 text-xs text-[#737974] sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-12">
        <span>WattWise — Electricity Bill Predictor</span>
        <span>Frontend prototype using simulated sample smart-home readings.</span>
      </footer>
    </div>
  );
}
