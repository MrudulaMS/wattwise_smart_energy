import {
  ArrowDownRight,
  ArrowUpRight,
  Gauge,
  IndianRupee,
  Leaf,
  Zap,
} from 'lucide-react';
import type { AnalyticsOverviewData } from '../../types/energy';

interface StatsOverviewProps {
  overview: AnalyticsOverviewData | null;
  ratePerUnitInr: number;
  isLoading: boolean;
}

function originLabel(origin: string): string {
  switch (origin) {
    case 'manual_readings':
      return 'From manual readings';
    case 'appliance_estimates':
      return 'From rated appliances';
    case 'manual_readings_and_appliance_estimates':
      return 'Manual + rated estimates';
    default:
      return 'No records yet';
  }
}

export function StatsOverview({
  overview,
  ratePerUnitInr,
  isLoading,
}: StatsOverviewProps) {
  const recordedKwh = overview?.total_recorded_kwh ?? 0;
  const estimatedApplianceKwh = overview?.total_estimated_appliance_kwh ?? 0;
  const displayMonthlyKwh =
    estimatedApplianceKwh > 0 ? estimatedApplianceKwh : recordedKwh;
  const displayCostInr =
    estimatedApplianceKwh > 0
      ? estimatedApplianceKwh * ratePerUnitInr
      : overview?.estimated_cost_inr ?? 0;
  const dailyAvg = overview?.daily_average_kwh ?? 0;
  const score = overview?.efficiency_indicator ?? null;
  const periodChange = overview?.period_change_percent ?? null;

  const cards = [
    {
      id: 'total-kwh',
      label: 'Est. Monthly Consumption',
      value: isLoading ? '...' : `${displayMonthlyKwh}`,
      unit: 'kWh',
      change: periodChange,
      positiveIsGood: false,
      subtext:
        recordedKwh > 0
          ? `${recordedKwh} kWh logged manually`
          : overview
          ? originLabel(overview.data_origin)
          : 'Loading...',
      icon: Zap,
    },
    {
      id: 'est-bill',
      label: 'Estimated Electricity Cost',
      value: isLoading ? '...' : `₹${Math.round(displayCostInr).toLocaleString('en-IN')}`,
      unit: '',
      change: periodChange,
      positiveIsGood: false,
      subtext: `at ₹${ratePerUnitInr.toFixed(2)}/kWh`,
      icon: IndianRupee,
    },
    {
      id: 'avg-daily',
      label: 'Average Daily Consumption',
      value: isLoading ? '...' : `${dailyAvg}`,
      unit: 'kWh/day',
      change: null,
      positiveIsGood: false,
      subtext: `${overview?.reading_count ?? 0} reading(s) logged`,
      icon: Gauge,
    },
    {
      id: 'efficiency',
      label: 'Usage Efficiency Indicator',
      value: isLoading ? '...' : score !== null ? `${score}` : '—',
      unit: score !== null ? '/ 100' : '',
      change: null,
      positiveIsGood: true,
      subtext: `${overview?.active_appliance_count ?? 0} of ${overview?.appliance_count ?? 0} devices enabled`,
      icon: Leaf,
    },
  ];

  return (
    <section aria-label="Monthly energy overview">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          const hasChange = typeof card.change === 'number';
          const isPositive = (card.change ?? 0) >= 0;
          const isGoodTrend = card.positiveIsGood ? isPositive : !isPositive;

          return (
            <div
              key={card.id}
              className="group rounded-2xl border border-[#E6E3DC] bg-white p-5 shadow-[0_2px_10px_rgba(28,31,29,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D4CFC4] hover:shadow-[0_8px_24px_rgba(28,31,29,0.06)]"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="text-xs font-medium text-[#646A65]">{card.label}</span>
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F3F1EB] text-[#4A7C59] transition-colors group-hover:bg-[#EBF2ED]">
                  <Icon className="h-4 w-4" />
                </div>
              </div>

              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="font-display text-2xl font-bold tracking-tight text-[#1C1F1D] sm:text-[28px]">
                  {card.value}
                </span>
                {card.unit && (
                  <span className="text-sm font-medium text-[#707671]">{card.unit}</span>
                )}
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 pt-2.5 border-t border-[#F2EFE9]">
                {hasChange ? (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
                      isGoodTrend
                        ? 'bg-[#EBF2ED] text-[#2F5D3D]'
                        : 'bg-[#FAF0E6] text-[#9A5B25]'
                    }`}
                  >
                    {isPositive ? (
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    ) : (
                      <ArrowDownRight className="h-3.5 w-3.5" />
                    )}
                    {Math.abs(card.change!).toFixed(1)}%
                  </span>
                ) : (
                  <span className="rounded-full bg-[#F3F1EB] px-2 py-0.5 text-[11px] font-medium text-[#646A65]">
                    {overview && overview.effective_monthly_kwh > 0 ? 'Live DB' : 'Awaiting data'}
                  </span>
                )}
                <span className="truncate text-[11px] text-[#787E79]">{card.subtext}</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
