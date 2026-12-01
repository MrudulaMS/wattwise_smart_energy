import { useState, type FormEvent } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, CalendarRange, Flame, Loader2, Plus, TrendingUp, X } from 'lucide-react';
import type {
  AnalyticsOverviewData,
  ApplianceData,
  ConsumptionTrendDataPoint,
  EnergyReadingData,
  RoomSummaryData,
} from '../../types/energy';
import { DemoBadge } from '../common/DemoBadge';
import { EmptyState } from '../common/EmptyState';

interface EnergyAnalyticsSectionProps {
  overview: AnalyticsOverviewData | null;
  trend: ConsumptionTrendDataPoint[];
  period: 'daily' | 'monthly';
  onChangePeriod: (period: 'daily' | 'monthly') => void;
  startDate: string;
  endDate: string;
  onChangeDateFilter: (start: string, end: string) => void;
  readings: EnergyReadingData[];
  rooms: RoomSummaryData[];
  appliances: ApplianceData[];
  onCreateReading: (payload: {
    room_id?: string | null;
    appliance_id?: string | null;
    consumption_kwh: number;
    reading_date: string;
    notes?: string;
  }) => Promise<void>;
  isLoading: boolean;
}

const BAR_COLORS = ['#4A7C59', '#6E9B7B', '#8FB399', '#B7CEBD', '#D1A96A', '#C8C3B8'];

interface TooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: ConsumptionTrendDataPoint }>;
  label?: string;
}

function TrendTooltip({ active, payload, label }: TooltipProps) {
  if (!active || !payload || !payload[0]?.payload) return null;
  const pt = payload[0].payload;
  return (
    <div className="rounded-xl border border-[#E2DFD7] bg-white/95 p-3 shadow-md backdrop-blur-sm">
      <p className="text-xs font-semibold text-[#1C1F1D]">{label}</p>
      <div className="mt-1 space-y-1 text-xs">
        <p className="font-semibold text-[#4A7C59]">{pt.consumption_kwh} kWh</p>
        <p className="text-[#5E645F]">
          Cost: ₹{Math.round(pt.estimated_cost_inr).toLocaleString('en-IN')}
        </p>
        <p className="text-[11px] text-[#787E79]">Source: {pt.data_source}</p>
      </div>
    </div>
  );
}

export function EnergyAnalyticsSection({
  overview,
  trend,
  period,
  onChangePeriod,
  startDate,
  endDate,
  onChangeDateFilter,
  readings,
  rooms,
  appliances,
  onCreateReading,
  isLoading,
}: EnergyAnalyticsSectionProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [readingKwh, setReadingKwh] = useState('');
  const [readingDate, setReadingDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [selectedAppId, setSelectedAppId] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const breakdown = overview?.appliance_breakdown ?? [];
  const totalTrendKwh = trend.reduce((sum, p) => sum + p.consumption_kwh, 0);
  const peakPoint =
    trend.length > 0
      ? trend.reduce((max, p) => (p.consumption_kwh > max.consumption_kwh ? p : max), trend[0])
      : null;

  const handleSaveReading = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const val = Number(readingKwh);
    if (!readingKwh.trim() || Number.isNaN(val) || val < 0) {
      setFormError('Enter a valid non-negative consumption in kWh.');
      return;
    }
    if (!readingDate) {
      setFormError('Select a reading date.');
      return;
    }

    setIsSaving(true);
    try {
      await onCreateReading({
        room_id: selectedRoomId || null,
        appliance_id: selectedAppId || null,
        consumption_kwh: val,
        reading_date: readingDate,
        notes: notes.trim() || undefined,
      });
      setReadingKwh('');
      setNotes('');
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to log energy reading.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section aria-label="Energy consumption analytics" className="space-y-4">
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Main Trend Chart */}
        <div className="rounded-3xl border border-[#E6E3DC] bg-white p-5 shadow-[0_2px_14px_rgba(28,31,29,0.03)] sm:p-6 xl:col-span-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="font-display text-lg font-semibold text-[#1C1F1D] sm:text-xl">
                  Energy Consumption Trend
                </h2>
                <DemoBadge label="Manual & Bill Records" compact />
              </div>
              <p className="mt-1 text-sm text-[#646A65]">
                {period === 'daily'
                  ? 'Recorded daily consumption entries from your database.'
                  : 'Monthly consumption aggregated from saved bills or readings.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl bg-[#F3F1EB] p-1">
                <button
                  type="button"
                  onClick={() => onChangePeriod('daily')}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                    period === 'daily'
                      ? 'bg-white text-[#1C1F1D] shadow-xs'
                      : 'text-[#626863] hover:text-[#1C1F1D]'
                  }`}
                >
                  Daily
                </button>
                <button
                  type="button"
                  onClick={() => onChangePeriod('monthly')}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                    period === 'monthly'
                      ? 'bg-white text-[#1C1F1D] shadow-xs'
                      : 'text-[#626863] hover:text-[#1C1F1D]'
                  }`}
                >
                  Monthly
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setFormError(null);
                  setModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A7C59] px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-[#3C6849]"
              >
                <Plus className="h-3.5 w-3.5" />
                Log Reading
              </button>
            </div>
          </div>

          {/* Date Filter Row */}
          <div className="mt-4 flex flex-wrap items-center gap-2.5 rounded-2xl bg-[#FAF9F6] border border-[#EFECE6] px-3.5 py-2.5 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#5B615C]">
              <CalendarRange className="h-3.5 w-3.5 text-[#4A7C59]" />
              Date Filter:
            </span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => onChangeDateFilter(e.target.value, endDate)}
              className="rounded-lg border border-[#E0DDD5] bg-white px-2.5 py-1 text-xs text-[#1C1F1D]"
            />
            <span className="text-[#787E79]">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => onChangeDateFilter(startDate, e.target.value)}
              className="rounded-lg border border-[#E0DDD5] bg-white px-2.5 py-1 text-xs text-[#1C1F1D]"
            />
            {(startDate || endDate) && (
              <button
                type="button"
                onClick={() => onChangeDateFilter('', '')}
                className="rounded-lg px-2 py-1 font-medium text-[#4A7C59] hover:bg-[#EBF2ED]"
              >
                Clear
              </button>
            )}
          </div>

          {/* Summary Badges */}
          {trend.length > 0 && peakPoint && (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-2 rounded-xl bg-[#EBF2ED] px-3 py-1.5 text-xs font-medium text-[#2E5439]">
                <TrendingUp className="h-3.5 w-3.5" />
                <span>{totalTrendKwh.toFixed(1)} kWh across {trend.length} period(s)</span>
              </div>
              <div className="inline-flex items-center gap-2 rounded-xl bg-[#FAF0E6] px-3 py-1.5 text-xs font-medium text-[#9A5B25]">
                <Flame className="h-3.5 w-3.5" />
                <span>
                  Peak: {peakPoint.label} ({peakPoint.consumption_kwh} kWh)
                </span>
              </div>
            </div>
          )}

          {/* Chart or Empty State */}
          <div className="mt-5">
            {isLoading ? (
              <div className="flex h-64 items-center justify-center text-sm text-[#646A65]">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#4A7C59]" />
                Loading analytics...
              </div>
            ) : trend.length === 0 ? (
              <EmptyState
                icon={<BarChart3 className="h-5 w-5" />}
                title="No energy readings recorded yet"
                description="Log manual kWh readings or add monthly bills in History to plot your real household consumption trend."
                action={
                  <button
                    type="button"
                    onClick={() => setModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A7C59] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3C6849]"
                  >
                    <Plus className="h-4 w-4" />
                    Log First Reading
                  </button>
                }
              />
            ) : (
              <div className="h-64 w-full sm:h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trend} margin={{ top: 10, right: 14, left: 4, bottom: 0 }}>
                    <defs>
                      <linearGradient id="wattwiseSageFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4A7C59" stopOpacity={0.24} />
                        <stop offset="95%" stopColor="#4A7C59" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EFECE6" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: '#6C726D', fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: '#6C726D', fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                      unit=" kWh"
                      width={72}
                    />
                    <Tooltip content={<TrendTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="consumption_kwh"
                      name="Consumption (kWh)"
                      stroke="#4A7C59"
                      strokeWidth={2.5}
                      fill="url(#wattwiseSageFill)"
                      activeDot={{ r: 5, fill: '#4A7C59', stroke: '#FFFFFF', strokeWidth: 2 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        {/* Appliance Consumption Breakdown */}
        <div className="flex flex-col justify-between rounded-3xl border border-[#E6E3DC] bg-white p-5 shadow-[0_2px_14px_rgba(28,31,29,0.03)] sm:p-6 xl:col-span-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-lg font-semibold text-[#1C1F1D]">
                Usage by Appliance
              </h3>
              <DemoBadge label="DB Breakdown" compact />
            </div>
            <p className="mt-1 text-xs text-[#646A65]">
              Based on your saved appliance estimates and recorded readings.
            </p>

            {breakdown.length === 0 ? (
              <div className="mt-6">
                <EmptyState
                  icon={<BarChart3 className="h-5 w-5" />}
                  title="No breakdown yet"
                  description="Add appliances or log readings to see which devices consume the most power."
                />
              </div>
            ) : (
              <div className="mt-4 h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={breakdown.slice(0, 6).map((b) => ({
                      name: b.appliance_name,
                      kwh: b.recorded_kwh > 0 ? b.recorded_kwh : b.estimated_kwh,
                    }))}
                    layout="vertical"
                    margin={{ top: 0, right: 16, left: 0, bottom: 0 }}
                  >
                    <XAxis type="number" hide />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={112}
                      tick={{ fill: '#434844', fontSize: 11.5 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(value) => [`${value} kWh`, 'Usage']}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #E2DFD7',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="kwh" radius={[0, 8, 8, 0]} barSize={16}>
                      {breakdown.slice(0, 6).map((entry, idx) => (
                        <Cell
                          key={entry.appliance_name}
                          fill={BAR_COLORS[idx % BAR_COLORS.length]}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {breakdown.length > 0 && (
            <div className="mt-4 space-y-2 border-t border-[#F2EFE9] pt-3">
              {breakdown.slice(0, 4).map((item, idx) => {
                const kwhVal = item.recorded_kwh > 0 ? item.recorded_kwh : item.estimated_kwh;
                return (
                  <div key={item.appliance_name} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-[#4D534E] truncate">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: BAR_COLORS[idx % BAR_COLORS.length] }}
                      />
                      <span className="truncate">{item.appliance_name}</span>
                    </span>
                    <span className="font-semibold text-[#1C1F1D] shrink-0">
                      {kwhVal} kWh ({item.share_percent}%)
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recent Manual Readings List */}
      {readings.length > 0 && (
        <div className="rounded-3xl border border-[#E6E3DC] bg-white p-5 sm:p-6">
          <h3 className="font-display text-base font-semibold text-[#1C1F1D]">
            Recent Recorded Readings ({readings.length})
          </h3>
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {readings.slice(0, 6).map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between rounded-2xl border border-[#EFECE6] bg-[#FAF9F6] px-4 py-3 text-xs"
              >
                <div>
                  <p className="font-semibold text-[#1C1F1D]">
                    {r.reading_date} • {r.room_name || 'Whole Home'}
                  </p>
                  <p className="text-[#6B716C]">
                    {r.appliance_name ? `${r.appliance_name} • ` : ''}
                    {r.source === 'manual_entry' ? 'Manual Entry' : 'Appliance Estimate'}
                  </p>
                </div>
                <span className="font-display text-sm font-bold text-[#4A7C59]">
                  {r.consumption_kwh} kWh
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Log Reading Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1F1D]/30 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-3xl border border-[#E6E3DC] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFECE6]">
              <h3 className="font-display text-lg font-semibold text-[#1C1F1D]">
                Log Energy Reading
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-[#6B716C] hover:bg-[#F3F1EB]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveReading} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#3C413D]">
                    Consumption (kWh) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={readingKwh}
                    onChange={(e) => setReadingKwh(e.target.value)}
                    placeholder="e.g., 14.5"
                    className="mt-1.5 w-full rounded-xl border border-[#E0DDD5] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1F1D] focus:border-[#4A7C59] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3C413D]">
                    Reading Date *
                  </label>
                  <input
                    type="date"
                    value={readingDate}
                    onChange={(e) => setReadingDate(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#E0DDD5] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1F1D] focus:border-[#4A7C59] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3C413D]">
                  Room (Optional)
                </label>
                <select
                  value={selectedRoomId}
                  onChange={(e) => setSelectedRoomId(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#E0DDD5] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1F1D] focus:border-[#4A7C59] focus:bg-white focus:outline-none"
                >
                  <option value="">Whole Home / General Meter</option>
                  {rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.room_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3C413D]">
                  Appliance (Optional)
                </label>
                <select
                  value={selectedAppId}
                  onChange={(e) => setSelectedAppId(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#E0DDD5] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1F1D] focus:border-[#4A7C59] focus:bg-white focus:outline-none"
                >
                  <option value="">None / General</option>
                  {appliances.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.appliance_name} ({a.room_name || 'Room'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3C413D]">
                  Notes (Optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g., Meter reading at 8 PM"
                  className="mt-1.5 w-full rounded-xl border border-[#E0DDD5] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1F1D] focus:border-[#4A7C59] focus:bg-white focus:outline-none"
                />
              </div>

              {formError && <p className="text-xs text-[#A33D26]">{formError}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-[#DCD8CE] px-4 py-2 text-xs font-semibold text-[#4D534E] hover:bg-[#FAF9F6]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A7C59] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3C6849] disabled:opacity-60"
                >
                  {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Save Reading
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
