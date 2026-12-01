import { useState, type FormEvent } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  Loader2,
  Plus,
  Receipt,
  Trash2,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { MonthlyBillData } from '../../types/energy';
import { DemoBadge } from '../common/DemoBadge';
import { EmptyState } from '../common/EmptyState';

interface HistorySectionProps {
  bills: MonthlyBillData[];
  onCreateBill: (payload: {
    billing_month: string;
    units_consumed: number;
    actual_bill_amount: number;
    notes?: string;
  }) => Promise<void>;
  onDeleteBill: (billId: string) => Promise<void>;
  isLoading: boolean;
}

export function HistorySection({
  bills,
  onCreateBill,
  onDeleteBill,
  isLoading,
}: HistorySectionProps) {
  const [filterMode, setFilterMode] = useState<'all' | 'decreased' | 'increased'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [billingMonth, setBillingMonth] = useState(() =>
    new Date().toISOString().slice(0, 7)
  );
  const [units, setUnits] = useState('');
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const records = bills.filter((rec) => {
    if (filterMode === 'decreased') {
      return rec.usage_change_percent !== null && rec.usage_change_percent < 0;
    }
    if (filterMode === 'increased') {
      return rec.usage_change_percent !== null && rec.usage_change_percent > 0;
    }
    return true;
  });

  const avgBill =
    bills.length > 0
      ? Math.round(
          bills.reduce((sum, r) => sum + r.actual_bill_amount, 0) / bills.length
        )
      : 0;
  const avgUnits =
    bills.length > 0
      ? Math.round(bills.reduce((sum, r) => sum + r.units_consumed, 0) / bills.length)
      : 0;
  const lowestBill =
    bills.length > 0
      ? bills.reduce((min, b) => (b.units_consumed < min.units_consumed ? b : min), bills[0])
      : null;

  const chartData = [...bills]
    .sort((a, b) => a.billing_month.localeCompare(b.billing_month))
    .map((b) => ({
      month: b.billing_month,
      units: b.units_consumed,
      amount: b.actual_bill_amount,
    }));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(billingMonth)) {
      setFormError('Select a valid billing month (YYYY-MM).');
      return;
    }
    const parsedUnits = Number(units);
    const parsedAmount = Number(amount);
    if (!units.trim() || Number.isNaN(parsedUnits) || parsedUnits < 0) {
      setFormError('Enter non-negative units consumed.');
      return;
    }
    if (!amount.trim() || Number.isNaN(parsedAmount) || parsedAmount < 0) {
      setFormError('Enter non-negative bill amount in ₹.');
      return;
    }

    setIsSaving(true);
    try {
      await onCreateBill({
        billing_month: billingMonth,
        units_consumed: parsedUnits,
        actual_bill_amount: parsedAmount,
        notes: notes.trim() || undefined,
      });
      setUnits('');
      setAmount('');
      setNotes('');
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save monthly bill.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section aria-label="Monthly electricity billing history" className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-display text-xl font-semibold text-[#1C1F1D]">
              Consumption &amp; Billing History
            </h2>
            <DemoBadge label="Saved Monthly Bills" compact />
          </div>
          <p className="mt-1 text-sm text-[#646A65]">
            Record your actual electricity bills to compare monthly consumption and costs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: 'All Months' },
              { id: 'decreased', label: 'Lower Usage' },
              { id: 'increased', label: 'Higher Usage' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id as typeof filterMode)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  filterMode === tab.id
                    ? 'bg-[#1C1F1D] text-white'
                    : 'border border-[#E2DFD7] bg-white text-[#5B615C] hover:bg-[#FAF9F6]'
                }`}
              >
                {tab.label}
              </button>
            ))}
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
            Add Monthly Bill
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E6E3DC] bg-white p-4">
          <p className="text-xs text-[#646A65]">Average Units</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#1C1F1D]">
            {avgUnits} <span className="text-sm font-medium text-[#6C726D]">kWh</span>
          </p>
        </div>
        <div className="rounded-2xl border border-[#E6E3DC] bg-white p-4">
          <p className="text-xs text-[#646A65]">Average Bill Amount</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#1C1F1D]">
            ₹{avgBill.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E6E3DC] bg-white p-4">
          <p className="text-xs text-[#646A65]">Lowest Usage Month</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#4A7C59]">
            {lowestBill ? (
              <>
                {lowestBill.billing_month}{' '}
                <span className="text-sm font-medium text-[#6C726D]">
                  ({lowestBill.units_consumed} kWh)
                </span>
              </>
            ) : (
              '—'
            )}
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center rounded-3xl border border-[#E6E3DC] bg-white p-10 text-sm text-[#646A65]">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#4A7C59]" />
          Loading billing history...
        </div>
      ) : bills.length === 0 ? (
        <EmptyState
          icon={<Receipt className="h-5 w-5" />}
          title="No monthly bills saved yet"
          description="Add your past electricity bills (month, units consumed, and bill amount) to compare monthly usage trends."
          action={
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A7C59] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3C6849]"
            >
              <Plus className="h-4 w-4" />
              Add First Bill
            </button>
          }
        />
      ) : (
        <>
          {/* Bill History Graph */}
          <div className="rounded-3xl border border-[#E6E3DC] bg-white p-5 sm:p-6">
            <h3 className="font-display text-base font-semibold text-[#1C1F1D]">
              Monthly Units Comparison
            </h3>
            <div className="mt-4 h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 12, left: 4, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFECE6" vertical={false} />
                  <XAxis
                    dataKey="month"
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
                  <Tooltip
                    formatter={(val, name) => [
                      name === 'units' ? `${val} kWh` : `₹${val}`,
                      name === 'units' ? 'Units Consumed' : 'Bill Amount',
                    ]}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #E2DFD7',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="units" fill="#4A7C59" radius={[8, 8, 0, 0]} barSize={32} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-3xl border border-[#E6E3DC] bg-white shadow-[0_2px_14px_rgba(28,31,29,0.03)] md:block">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EFECE6] bg-[#FAF9F6] text-xs font-semibold uppercase tracking-wider text-[#6A706B]">
                  <th className="px-6 py-4">Billing Month</th>
                  <th className="px-6 py-4">Units Consumed</th>
                  <th className="px-6 py-4">Actual Bill</th>
                  <th className="px-6 py-4">Usage Change</th>
                  <th className="px-6 py-4">Notes</th>
                  <th className="px-6 py-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EFE9] text-sm">
                {records.map((row) => {
                  const hasChange = row.usage_change_percent !== null;
                  const isDrop = (row.usage_change_percent ?? 0) <= 0;
                  return (
                    <tr key={row.id} className="transition-colors hover:bg-[#FAF9F6]/80">
                      <td className="px-6 py-4 font-semibold text-[#1C1F1D]">
                        <div className="flex items-center gap-2.5">
                          <Calendar className="h-4 w-4 text-[#4A7C59]" />
                          {row.billing_month}
                        </div>
                      </td>
                      <td className="px-6 py-4 font-medium text-[#343935]">
                        {row.units_consumed} kWh
                      </td>
                      <td className="px-6 py-4 font-semibold text-[#1C1F1D]">
                        ₹{row.actual_bill_amount.toLocaleString('en-IN')}
                      </td>
                      <td className="px-6 py-4">
                        {hasChange ? (
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              isDrop
                                ? 'bg-[#EBF2ED] text-[#2F5D3D]'
                                : 'bg-[#FAF0E6] text-[#9A5B25]'
                            }`}
                          >
                            {isDrop ? (
                              <ArrowDownRight className="h-3.5 w-3.5" />
                            ) : (
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            )}
                            {Math.abs(row.usage_change_percent!)}%
                          </span>
                        ) : (
                          <span className="text-xs text-[#7A807B]">Baseline</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-[#646A65]">{row.notes || '—'}</td>
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => void onDeleteBill(row.id)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-[#A33D26] hover:bg-[#FDF2F0]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {records.map((row) => (
              <div
                key={row.id}
                className="rounded-2xl border border-[#E6E3DC] bg-white p-4 shadow-2xs"
              >
                <div className="flex items-center justify-between">
                  <p className="font-display text-base font-semibold text-[#1C1F1D]">
                    {row.billing_month}
                  </p>
                  <button
                    type="button"
                    onClick={() => void onDeleteBill(row.id)}
                    className="text-xs font-medium text-[#A33D26]"
                  >
                    Delete
                  </button>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-xs text-[#6B716C]">Units Consumed</p>
                    <p className="font-semibold text-[#1C1F1D]">{row.units_consumed} kWh</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#6B716C]">Actual Bill</p>
                    <p className="font-semibold text-[#1C1F1D]">
                      ₹{row.actual_bill_amount.toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Add Monthly Bill Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1F1D]/30 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-3xl border border-[#E6E3DC] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFECE6]">
              <h3 className="font-display text-lg font-semibold text-[#1C1F1D]">
                Add Monthly Electricity Bill
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-[#6B716C] hover:bg-[#F3F1EB]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#3C413D]">
                  Billing Month (YYYY-MM) *
                </label>
                <input
                  type="month"
                  value={billingMonth}
                  onChange={(e) => setBillingMonth(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#E0DDD5] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1F1D] focus:border-[#4A7C59] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#3C413D]">
                    Units Consumed (kWh) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={units}
                    onChange={(e) => setUnits(e.target.value)}
                    placeholder="e.g., 385"
                    className="mt-1.5 w-full rounded-xl border border-[#E0DDD5] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1F1D] focus:border-[#4A7C59] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3C413D]">
                    Actual Bill Amount (₹) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="e.g., 3050"
                    className="mt-1.5 w-full rounded-xl border border-[#E0DDD5] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1F1D] focus:border-[#4A7C59] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3C413D]">
                  Notes (Optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g., Summer AC usage"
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
                  Save Bill
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
