import { useState } from 'react';
import { Activity, Check, Lightbulb, PlugZap, Snowflake, TrendingUp } from 'lucide-react';
import type { RecommendationData } from '../../types/energy';

interface EnergyTipsSectionProps {
  recommendations: RecommendationData[];
}

const CATEGORY_ICON: Record<RecommendationData['category'], typeof Snowflake> = {
  Cooling: Snowflake,
  Lighting: Lightbulb,
  Standby: PlugZap,
  Monitoring: Activity,
  Trends: TrendingUp,
};

export function EnergyTipsSection({ recommendations }: EnergyTipsSectionProps) {
  const [appliedIds, setAppliedIds] = useState<string[]>([]);

  const toggleTip = (id: string) => {
    setAppliedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const totalEstSavings = recommendations
    .filter((t) => appliedIds.includes(t.id) && t.estimated_savings_inr)
    .reduce((sum, t) => sum + (t.estimated_savings_inr ?? 0), 0);

  return (
    <section aria-label="Energy saving tips" className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#1C1F1D] sm:text-xl">
            Energy-Saving Recommendations
          </h2>
          <p className="mt-1 text-sm text-[#646A65]">
            Rule-based suggestions derived from your saved appliances, rooms, and billing records.
          </p>
        </div>

        {totalEstSavings > 0 && (
          <div className="inline-flex items-center gap-2 self-start rounded-full bg-[#EBF2ED] px-3.5 py-1.5 text-xs font-semibold text-[#2E5439]">
            <Check className="h-3.5 w-3.5" />
            Est. savings planned: ~₹{totalEstSavings}/mo
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {recommendations.map((tip) => {
          const Icon = CATEGORY_ICON[tip.category] ?? Activity;
          const isApplied = appliedIds.includes(tip.id);

          return (
            <div
              key={tip.id}
              className={`flex flex-col justify-between rounded-2xl border p-5 transition-all duration-200 ${
                isApplied
                  ? 'border-[#4A7C59]/40 bg-[#F5F9F6]'
                  : 'border-[#E6E3DC] bg-white hover:border-[#D5D0C5]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EBF2ED] text-[#4A7C59]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="rounded-full bg-[#F3F1EB] px-2.5 py-1 text-[11px] font-semibold text-[#575D58]">
                    {tip.impact}
                  </span>
                </div>

                <h3 className="mt-4 font-display text-base font-semibold text-[#1C1F1D]">
                  {tip.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#646A65]">
                  {tip.description}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between pt-3 border-t border-[#EFECE6]">
                <span className="text-xs font-semibold text-[#4A7C59]">
                  {tip.estimated_savings_inr
                    ? `Save ~₹${tip.estimated_savings_inr}/mo`
                    : tip.category}
                </span>
                <button
                  type="button"
                  onClick={() => toggleTip(tip.id)}
                  className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    isApplied
                      ? 'bg-[#4A7C59] text-white'
                      : 'bg-[#F3F1EB] text-[#3F4540] hover:bg-[#E7E3DA]'
                  }`}
                >
                  {isApplied && <Check className="h-3 w-3" />}
                  {isApplied ? 'Planned' : 'Apply Tip'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
