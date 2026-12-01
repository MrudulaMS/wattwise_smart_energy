import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  Calculator,
  CheckCircle2,
  IndianRupee,
  Loader2,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import type { BillPredictionData } from '../../types/energy';
import { apiClient } from '../../services/apiClient';
import { DemoBadge } from '../common/DemoBadge';
import { EmptyState } from '../common/EmptyState';

interface BillPredictorPageProps {
  defaultRateInr?: number;
}

interface FormState {
  monthlyUnits: string;
  billingDays: string;
  ratePerUnit: string;
  fixedCharge: string;
  previousMonthUnits: string;
}

interface FormErrors {
  monthlyUnits?: string;
  billingDays?: string;
  ratePerUnit?: string;
  fixedCharge?: string;
  previousMonthUnits?: string;
}

export function BillPredictorPage({ defaultRateInr = 7.8 }: BillPredictorPageProps) {
  const [form, setForm] = useState<FormState>({
    monthlyUnits: '',
    billingDays: '30',
    ratePerUnit: String(defaultRateInr),
    fixedCharge: '100',
    previousMonthUnits: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [result, setResult] = useState<BillPredictionData | null>(null);
  const [recentPredictions, setRecentPredictions] = useState<BillPredictionData[]>([]);

  useEffect(() => {
    let active = true;
    apiClient
      .getRecentPredictions()
      .then((rows) => {
        if (!active) return;
        setRecentPredictions(rows);
        if (rows.length > 0 && !result) {
          setResult(rows[0]);
        }
      })
      .catch(() => {
        // Ignore if initial load fails; form submission handles explicit errors
      });
    return () => {
      active = false;
    };
  }, []);

  const validate = (values: FormState): FormErrors => {
    const nextErrors: FormErrors = {};
    const kwh = Number(values.monthlyUnits);
    if (!values.monthlyUnits.trim() || Number.isNaN(kwh) || kwh < 0) {
      nextErrors.monthlyUnits = 'Enter a non-negative consumption in kWh.';
    }

    const days = Number(values.billingDays);
    if (
      !values.billingDays.trim() ||
      Number.isNaN(days) ||
      !Number.isInteger(days) ||
      days < 1 ||
      days > 365
    ) {
      nextErrors.billingDays = 'Billing days must be a whole number between 1 and 365.';
    }

    const rate = Number(values.ratePerUnit);
    if (!values.ratePerUnit.trim() || Number.isNaN(rate) || rate < 0) {
      nextErrors.ratePerUnit = 'Rate per unit cannot be negative.';
    }

    if (values.fixedCharge.trim()) {
      const fixed = Number(values.fixedCharge);
      if (Number.isNaN(fixed) || fixed < 0) {
        nextErrors.fixedCharge = 'Fixed charge cannot be negative.';
      }
    }

    if (values.previousMonthUnits.trim()) {
      const prev = Number(values.previousMonthUnits);
      if (Number.isNaN(prev) || prev < 0) {
        nextErrors.previousMonthUnits = 'Previous month units cannot be negative.';
      }
    }

    return nextErrors;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setApiError(null);
    setSuccessNotice(null);
    const validationErrors = validate(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setIsCalculating(true);
    try {
      const predicted = await apiClient.predictBill({
        monthly_units: Number(form.monthlyUnits),
        billing_days: Number(form.billingDays),
        rate_per_unit: Number(form.ratePerUnit),
        fixed_charge: form.fixedCharge.trim() ? Number(form.fixedCharge) : 0,
        previous_month_units: form.previousMonthUnits.trim()
          ? Number(form.previousMonthUnits)
          : null,
      });
      setResult(predicted);
      setRecentPredictions((prev) => [predicted, ...prev].slice(0, 10));
      setSuccessNotice('Prediction calculated and saved to your account.');
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Unable to calculate prediction.');
    } finally {
      setIsCalculating(false);
    }
  };

  const handleReset = () => {
    setForm({
      monthlyUnits: '',
      billingDays: '30',
      ratePerUnit: String(defaultRateInr),
      fixedCharge: '100',
      previousMonthUnits: '',
    });
    setErrors({});
    setApiError(null);
    setSuccessNotice(null);
    setResult(null);
  };

  return (
    <section aria-label="Electricity Bill Predictor" className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-display text-xl font-semibold text-[#1C1F1D] sm:text-2xl">
              Electricity Bill Predictor
            </h2>
            <DemoBadge label="Saved to Your Account" />
          </div>
          <p className="mt-1 text-sm text-[#646A65]">
            Calculates an estimated bill from your entered kWh, days, rate per unit, and optional fixed charge. Not an official utility tariff bill.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Form Panel */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-3xl border border-[#E6E3DC] bg-white p-5 shadow-[0_2px_14px_rgba(28,31,29,0.03)] sm:p-6 lg:col-span-5"
        >
          <div className="flex items-center gap-2.5 pb-4 border-b border-[#EFECE6]">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EBF2ED] text-[#4A7C59]">
              <Calculator className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-display text-base font-semibold text-[#1C1F1D]">
                Prediction Inputs
              </h3>
              <p className="text-xs text-[#6B716C]">Validated and persisted via FastAPI</p>
            </div>
          </div>

          {apiError && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#E7C2B9] bg-[#FDF2F0] p-3 text-xs text-[#A33D26]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{apiError}</span>
            </div>
          )}

          {successNotice && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#CFE0D4] bg-[#EBF2ED] p-3 text-xs text-[#2B5237]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4A7C59]" />
              <span>{successNotice}</span>
            </div>
          )}

          <div className="mt-5 space-y-4">
            <div>
              <label htmlFor="input-kwh" className="block text-xs font-semibold text-[#3C413D]">
                Monthly Units (kWh) *
              </label>
              <input
                id="input-kwh"
                type="number"
                step="0.1"
                min="0"
                value={form.monthlyUnits}
                onChange={(e) => setForm((p) => ({ ...p, monthlyUnits: e.target.value }))}
                placeholder="e.g., 350"
                className="mt-1.5 w-full rounded-xl border border-[#E0DDD5] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1F1D] focus:border-[#4A7C59] focus:bg-white focus:outline-none"
              />
              {errors.monthlyUnits && (
                <p className="mt-1 text-xs text-[#B54C35]">{errors.monthlyUnits}</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="input-days" className="block text-xs font-semibold text-[#3C413D]">
                  Billing Days *
                </label>
                <input
                  id="input-days"
                  type="number"
                  min="1"
                  max="365"
                  value={form.billingDays}
                  onChange={(e) => setForm((p) => ({ ...p, billingDays: e.target.value }))}
                  className="mt-1.5 w-full rounded-xl border border-[#E0DDD5] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1F1D] focus:border-[#4A7C59] focus:bg-white focus:outline-none"
                />
                {errors.billingDays && (
                  <p className="mt-1 text-xs text-[#B54C35]">{errors.billingDays}</p>
                )}
              </div>

              <div>
                <label htmlFor="input-rate" className="block text-xs font-semibold text-[#3C413D]">
                  Rate per Unit (₹/kWh) *
                </label>
                <input
                  id="input-rate"
                  type="number"
                  step="0.1"
                  min="0"
                  value={form.ratePerUnit}
                  onChange={(e) => setForm((p) => ({ ...p, ratePerUnit: e.target.value }))}
                  className="mt-1.5 w-full rounded-xl border border-[#E0DDD5] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1F1D] focus:border-[#4A7C59] focus:bg-white focus:outline-none"
                />
                {errors.ratePerUnit && (
                  <p className="mt-1 text-xs text-[#B54C35]">{errors.ratePerUnit}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="input-fixed" className="block text-xs font-semibold text-[#3C413D]">
                  Fixed Charge (₹) <span className="font-normal text-[#808681]">(Optional)</span>
                </label>
                <input
                  id="input-fixed"
                  type="number"
                  step="1"
                  min="0"
                  value={form.fixedCharge}
                  onChange={(e) => setForm((p) => ({ ...p, fixedCharge: e.target.value }))}
                  placeholder="0"
                  className="mt-1.5 w-full rounded-xl border border-[#E0DDD5] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1F1D] focus:border-[#4A7C59] focus:bg-white focus:outline-none"
                />
                {errors.fixedCharge && (
                  <p className="mt-1 text-xs text-[#B54C35]">{errors.fixedCharge}</p>
                )}
              </div>

              <div>
                <label htmlFor="input-prev" className="block text-xs font-semibold text-[#3C413D]">
                  Previous Month (kWh) <span className="font-normal text-[#808681]">(Optional)</span>
                </label>
                <input
                  id="input-prev"
                  type="number"
                  step="0.1"
                  min="0"
                  value={form.previousMonthUnits}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, previousMonthUnits: e.target.value }))
                  }
                  placeholder="e.g., 380"
                  className="mt-1.5 w-full rounded-xl border border-[#E0DDD5] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1F1D] focus:border-[#4A7C59] focus:bg-white focus:outline-none"
                />
                {errors.previousMonthUnits && (
                  <p className="mt-1 text-xs text-[#B54C35]">{errors.previousMonthUnits}</p>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-2.5 pt-2 sm:flex-row">
              <button
                type="submit"
                disabled={isCalculating}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#4A7C59] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#3C6849] disabled:opacity-70"
              >
                {isCalculating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Predicting...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Predict My Bill
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#DCD8CE] bg-[#FAF9F6] px-4 py-3 text-sm font-medium text-[#4D534E] transition hover:bg-[#EFECE6]"
              >
                <RotateCcw className="h-4 w-4" />
                Reset
              </button>
            </div>
          </div>
        </form>

        {/* Result Panel */}
        <div className="lg:col-span-7">
          {isCalculating ? (
            <div className="flex h-full min-h-[380px] flex-col items-center justify-center rounded-3xl border border-[#E6E3DC] bg-white p-8 text-center">
              <Loader2 className="h-8 w-8 animate-spin text-[#4A7C59]" />
              <h3 className="mt-4 font-display text-lg font-semibold text-[#1C1F1D]">
                Calculating &amp; Saving Prediction...
              </h3>
            </div>
          ) : !result ? (
            <div className="h-full flex items-stretch">
              <div className="w-full">
                <EmptyState
                  icon={<IndianRupee className="h-5 w-5" />}
                  title="Ready to predict your electricity bill"
                  description="Enter your units (kWh), billing days, rate per unit, and optional fixed charge, then click “Predict My Bill”."
                />
              </div>
            </div>
          ) : (
            <div className="rounded-3xl border border-[#E6E3DC] bg-white p-5 shadow-[0_2px_14px_rgba(28,31,29,0.03)] sm:p-6 space-y-5">
              <div className="flex flex-col gap-4 rounded-2xl bg-[#F5F7F5] border border-[#DFEAE2] p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-[#626863]">
                    Estimated Total Bill
                  </p>
                  <p className="mt-1 font-display text-3xl font-bold tracking-tight text-[#1C1F1D] sm:text-4xl">
                    ₹{result.estimated_total_bill.toLocaleString('en-IN')}
                  </p>
                  <p className="mt-1 text-xs text-[#646A65]">
                    Energy charge ₹{result.estimated_energy_charge.toLocaleString('en-IN')} + fixed charge ₹{result.fixed_charge.toLocaleString('en-IN')}
                  </p>
                </div>

                {result.usage_change_percent !== null && (
                  <div
                    className={`rounded-2xl px-4 py-3 border ${
                      result.usage_change_percent <= 0
                        ? 'border-[#CFE0D4] bg-[#EBF2ED] text-[#2B5237]'
                        : 'border-[#EED8C5] bg-[#FAF0E6] text-[#9A5B25]'
                    }`}
                  >
                    <p className="text-[11px] font-medium opacity-85">vs. Previous Month</p>
                    <div className="mt-1 flex items-center gap-1 font-display text-lg font-bold">
                      {result.usage_change_percent <= 0 ? (
                        <ArrowDownRight className="h-4 w-4" />
                      ) : (
                        <ArrowUpRight className="h-4 w-4" />
                      )}
                      <span>{Math.abs(result.usage_change_percent)}%</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-[#ECE9E2] bg-[#FAF9F6] p-4">
                  <p className="text-xs text-[#646A65]">Units Entered</p>
                  <p className="mt-1 font-display text-xl font-bold text-[#1C1F1D]">
                    {result.monthly_units} <span className="text-xs font-medium text-[#6C726D]">kWh</span>
                  </p>
                </div>

                <div className="rounded-2xl border border-[#ECE9E2] bg-[#FAF9F6] p-4">
                  <p className="text-xs text-[#646A65]">Daily Avg. Units</p>
                  <p className="mt-1 font-display text-xl font-bold text-[#1C1F1D]">
                    {result.daily_average_units}{' '}
                    <span className="text-xs font-medium text-[#6C726D]">kWh/day</span>
                  </p>
                </div>

                <div className="rounded-2xl border border-[#ECE9E2] bg-[#FAF9F6] p-4">
                  <p className="text-xs text-[#646A65]">Daily Avg. Cost</p>
                  <p className="mt-1 font-display text-xl font-bold text-[#1C1F1D]">
                    ₹{result.daily_average_cost}{' '}
                    <span className="text-xs font-medium text-[#6C726D]">/day</span>
                  </p>
                </div>
              </div>

              <div className="pt-1">
                <h4 className="font-display text-sm font-semibold text-[#1C1F1D]">
                  Energy-Saving Recommendations
                </h4>
                <ul className="mt-2.5 space-y-2">
                  {result.tips.map((tip, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 rounded-xl bg-[#FAF9F6] p-3 text-xs leading-relaxed text-[#4D534E] border border-[#EFECE6]"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4A7C59]" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <p className="text-[11px] text-[#787E79] border-t border-[#EFECE6] pt-3">
                {result.disclaimer}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Saved Recent Predictions */}
      {recentPredictions.length > 0 && (
        <div className="rounded-3xl border border-[#E6E3DC] bg-white p-5 sm:p-6">
          <h3 className="font-display text-base font-semibold text-[#1C1F1D]">
            Saved Predictions ({recentPredictions.length})
          </h3>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {recentPredictions.slice(0, 6).map((p, idx) => (
              <button
                key={p.id ?? idx}
                type="button"
                onClick={() => setResult(p)}
                className="flex items-center justify-between rounded-2xl border border-[#EFECE6] bg-[#FAF9F6] px-4 py-3 text-left text-xs transition hover:border-[#4A7C59]/40"
              >
                <div>
                  <p className="font-semibold text-[#1C1F1D]">
                    {p.monthly_units} kWh • {p.billing_days} days
                  </p>
                  <p className="text-[#6B716C]">@ ₹{p.rate_per_unit}/kWh</p>
                </div>
                <span className="font-display text-sm font-bold text-[#4A7C59]">
                  ₹{p.estimated_total_bill.toLocaleString('en-IN')}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
