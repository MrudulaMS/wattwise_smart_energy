import { useState, type FormEvent } from 'react';
import {
  Cpu,
  Loader2,
  Pencil,
  Plus,
  SearchX,
  Trash2,
  X,
} from 'lucide-react';
import type {
  ApplianceData,
  AppliancePayload,
  ApplianceType,
  RoomSummaryData,
} from '../../types/energy';
import { ApplianceIcon } from '../common/ApplianceIcon';
import { DemoBadge } from '../common/DemoBadge';
import { EmptyState } from '../common/EmptyState';

interface ApplianceGridProps {
  appliances: ApplianceData[];
  rooms: RoomSummaryData[];
  onToggleAppliance: (appliance: ApplianceData) => Promise<void>;
  onCreateAppliance: (payload: AppliancePayload) => Promise<void>;
  onUpdateAppliance: (id: string, payload: Partial<AppliancePayload>) => Promise<void>;
  onDeleteAppliance: (id: string) => Promise<void>;
  selectedFilterRoom: string | 'all';
  onSelectFilterRoom: (roomId: string | 'all') => void;
  searchQuery?: string;
  onClearSearch?: () => void;
  title?: string;
  subtitle?: string;
}

const APPLIANCE_TYPES: ApplianceType[] = [
  'AC',
  'Refrigerator',
  'Television',
  'Washing Machine',
  'Ceiling Fan',
  'Lights',
  'Water Heater',
  'Other',
];

function getUsageLevel(kwh: number): {
  label: 'Low' | 'Moderate' | 'High';
  badgeClass: string;
  barPercent: number;
} {
  if (kwh >= 80) {
    return {
      label: 'High',
      badgeClass: 'bg-[#FAF0E6] text-[#9A5B25]',
      barPercent: Math.min(100, Math.round((kwh / 220) * 100)),
    };
  }
  if (kwh >= 30) {
    return {
      label: 'Moderate',
      badgeClass: 'bg-[#F4EFE4] text-[#7B6232]',
      barPercent: Math.min(85, Math.max(28, Math.round((kwh / 220) * 100))),
    };
  }
  return {
    label: 'Low',
    badgeClass: 'bg-[#EBF2ED] text-[#2F5D3D]',
    barPercent: Math.max(8, Math.min(40, Math.round((kwh / 220) * 100))),
  };
}

export function ApplianceGrid({
  appliances,
  rooms,
  onToggleAppliance,
  onCreateAppliance,
  onUpdateAppliance,
  onDeleteAppliance,
  selectedFilterRoom,
  onSelectFilterRoom,
  searchQuery = '',
  onClearSearch,
  title = 'Appliance Tracker',
  subtitle = 'Manage your household appliances. Monthly kWh is estimated from rated watts, hours/day, and days/month (simulated toggles only).',
}: ApplianceGridProps) {
  const [editingAppliance, setEditingAppliance] = useState<ApplianceData | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [roomId, setRoomId] = useState('');
  const [name, setName] = useState('');
  const [type, setType] = useState<ApplianceType>('AC');
  const [watts, setWatts] = useState('1200');
  const [hours, setHours] = useState('4');
  const [days, setDays] = useState('30');
  const [isEnabled, setIsEnabled] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const openCreateModal = () => {
    setEditingAppliance(null);
    setRoomId(
      selectedFilterRoom !== 'all' ? selectedFilterRoom : rooms[0]?.id ?? ''
    );
    setName('');
    setType('AC');
    setWatts('1200');
    setHours('4');
    setDays('30');
    setIsEnabled(true);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (appliance: ApplianceData) => {
    setEditingAppliance(appliance);
    setRoomId(appliance.room_id);
    setName(appliance.appliance_name);
    setType(appliance.appliance_type);
    setWatts(String(appliance.rated_power_watts));
    setHours(String(appliance.estimated_hours_per_day));
    setDays(String(appliance.estimated_days_per_month));
    setIsEnabled(appliance.is_enabled);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!roomId) {
      setFormError('Please select or create a room first.');
      return;
    }
    if (!name.trim()) {
      setFormError('Please enter an appliance name.');
      return;
    }
    const parsedWatts = Number(watts);
    const parsedHours = Number(hours);
    const parsedDays = Number(days);

    if (Number.isNaN(parsedWatts) || parsedWatts < 0) {
      setFormError('Rated power (watts) cannot be negative.');
      return;
    }
    if (Number.isNaN(parsedHours) || parsedHours < 0 || parsedHours > 24) {
      setFormError('Daily operating hours must be between 0 and 24.');
      return;
    }
    if (
      Number.isNaN(parsedDays) ||
      !Number.isInteger(parsedDays) ||
      parsedDays < 0 ||
      parsedDays > 31
    ) {
      setFormError('Monthly operating days must be a whole number from 0 to 31.');
      return;
    }

    setIsSaving(true);
    try {
      const payload: AppliancePayload = {
        room_id: roomId,
        appliance_name: name.trim(),
        appliance_type: type,
        rated_power_watts: parsedWatts,
        estimated_hours_per_day: parsedHours,
        estimated_days_per_month: parsedDays,
        is_enabled: isEnabled,
      };
      if (editingAppliance) {
        await onUpdateAppliance(editingAppliance.id, payload);
      } else {
        await onCreateAppliance(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save appliance.');
    } finally {
      setIsSaving(false);
    }
  };

  const getRoomName = (id: string, fallback?: string | null) =>
    fallback ?? rooms.find((r) => r.id === id)?.room_name ?? 'Room';

  const filtered = appliances.filter((item) => {
    const matchesRoom =
      selectedFilterRoom === 'all' || item.room_id === selectedFilterRoom;
    const query = searchQuery.trim().toLowerCase();
    const roomLabel = getRoomName(item.room_id, item.room_name).toLowerCase();
    const matchesSearch =
      !query ||
      item.appliance_name.toLowerCase().includes(query) ||
      item.appliance_type.toLowerCase().includes(query) ||
      roomLabel.includes(query);
    return matchesRoom && matchesSearch;
  });

  return (
    <section aria-label="Appliance energy tracker" className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-display text-lg font-semibold text-[#1C1F1D] sm:text-xl">
              {title}
            </h2>
            <DemoBadge label="Simulated UI Toggles" compact />
          </div>
          <p className="mt-1 text-sm text-[#646A65]">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSelectFilterRoom('all')}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                selectedFilterRoom === 'all'
                  ? 'bg-[#1C1F1D] text-white'
                  : 'border border-[#E2DFD7] bg-white text-[#5B615C] hover:bg-[#FAF9F6]'
              }`}
            >
              All ({appliances.length})
            </button>
            {rooms.map((room) => (
              <button
                key={room.id}
                type="button"
                onClick={() => onSelectFilterRoom(room.id)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  selectedFilterRoom === room.id
                    ? 'bg-[#4A7C59] text-white'
                    : 'border border-[#E2DFD7] bg-white text-[#5B615C] hover:bg-[#FAF9F6]'
                }`}
              >
                {room.room_name}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={rooms.length === 0}
            onClick={openCreateModal}
            title={rooms.length === 0 ? 'Create a room first' : 'Add appliance'}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A7C59] px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-[#3C6849] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Appliance
          </button>
        </div>
      </div>

      {appliances.length === 0 ? (
        <EmptyState
          icon={<Cpu className="h-5 w-5" />}
          title="No appliances added yet"
          description={
            rooms.length === 0
              ? 'First create a room in the Smart Home Energy Map above, then add your appliances to estimate monthly usage.'
              : 'Add appliances with their wattage and daily hours to calculate estimated monthly kWh and costs.'
          }
          action={
            rooms.length > 0 && (
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A7C59] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3C6849]"
              >
                <Plus className="h-4 w-4" />
                Add First Appliance
              </button>
            )
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<SearchX className="h-5 w-5" />}
          title="No matching appliances found"
          description="Try clearing your search filter or switching back to all rooms."
          action={
            onClearSearch && (
              <button
                type="button"
                onClick={() => {
                  onClearSearch();
                  onSelectFilterRoom('all');
                }}
                className="rounded-xl bg-[#4A7C59] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#3D6A4A]"
              >
                Reset Filters
              </button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((appliance) => {
            const roomName = getRoomName(appliance.room_id, appliance.room_name);
            const usage = getUsageLevel(appliance.estimated_monthly_kwh);

            return (
              <div
                key={appliance.id}
                className={`flex flex-col justify-between rounded-2xl border p-5 transition-all duration-200 ${
                  appliance.is_enabled
                    ? 'border-[#DFE5DF] bg-white shadow-[0_2px_12px_rgba(28,31,29,0.035)]'
                    : 'border-[#E8E5DD] bg-[#FAF9F6] opacity-90'
                }`}
              >
                <div>
                  {/* Card Top Row */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-colors ${
                          appliance.is_enabled
                            ? 'bg-[#EBF2ED] text-[#4A7C59]'
                            : 'bg-[#ECEAE3] text-[#7D837E]'
                        }`}
                      >
                        <ApplianceIcon category={appliance.appliance_type} className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate font-display text-base font-semibold text-[#1C1F1D]">
                          {appliance.appliance_name}
                        </h3>
                        <p className="truncate text-xs text-[#6B716C]">
                          {roomName} • {Math.round(appliance.rated_power_watts)} W •{' '}
                          {appliance.estimated_hours_per_day}h/day
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={appliance.is_enabled}
                      aria-label={`Toggle ${appliance.appliance_name}`}
                      onClick={() => void onToggleAppliance(appliance)}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[#4A7C59]/40 ${
                        appliance.is_enabled ? 'bg-[#4A7C59]' : 'bg-[#D4D0C7]'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                          appliance.is_enabled ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Metrics Row */}
                  <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-[#F7F5F0] p-3">
                    <div>
                      <p className="text-[11px] font-medium text-[#6C726D]">Est. Consumption</p>
                      <p className="mt-0.5 font-display text-base font-semibold text-[#1C1F1D]">
                        {appliance.estimated_monthly_kwh}{' '}
                        <span className="text-xs font-normal text-[#6C726D]">kWh/mo</span>
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-medium text-[#6C726D]">Est. Monthly Cost</p>
                      <p className="mt-0.5 font-display text-base font-semibold text-[#1C1F1D]">
                        ₹{Math.round(appliance.estimated_monthly_cost_inr).toLocaleString('en-IN')}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Usage Bar + Edit/Delete */}
                <div className="mt-4 pt-3 border-t border-[#EFECE6]">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#646A65]">
                      {appliance.is_enabled
                        ? `${appliance.estimated_days_per_month} days/mo • Enabled`
                        : 'Simulated Off (0 kWh)'}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${usage.badgeClass}`}
                    >
                      {usage.label} Usage
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#ECEAE3]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        appliance.is_enabled ? 'bg-[#4A7C59]' : 'bg-[#B9B5AC]'
                      }`}
                      style={{
                        width: `${appliance.is_enabled ? usage.barPercent : 0}%`,
                      }}
                    />
                  </div>
                  <div className="mt-3 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(appliance)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-[#4D534E] hover:bg-[#F3F1EB]"
                    >
                      <Pencil className="h-3 w-3" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteAppliance(appliance.id)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-[#A33D26] hover:bg-[#FDF2F0]"
                    >
                      <Trash2 className="h-3 w-3" />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Appliance Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1F1D]/30 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-lg rounded-3xl border border-[#E6E3DC] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFECE6]">
              <h3 className="font-display text-lg font-semibold text-[#1C1F1D]">
                {editingAppliance ? 'Edit Appliance' : 'Add Appliance'}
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
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#3C413D]">
                    Appliance Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Split AC"
                    className="mt-1.5 w-full rounded-xl border border-[#E0DDD5] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1F1D] focus:border-[#4A7C59] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3C413D]">
                    Room
                  </label>
                  <select
                    value={roomId}
                    onChange={(e) => setRoomId(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#E0DDD5] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1F1D] focus:border-[#4A7C59] focus:bg-white focus:outline-none"
                  >
                    {rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.room_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#3C413D]">
                    Appliance Type
                  </label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as ApplianceType)}
                    className="mt-1.5 w-full rounded-xl border border-[#E0DDD5] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1F1D] focus:border-[#4A7C59] focus:bg-white focus:outline-none"
                  >
                    {APPLIANCE_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3C413D]">
                    Rated Power (Watts)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={watts}
                    onChange={(e) => setWatts(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#E0DDD5] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1F1D] focus:border-[#4A7C59] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#3C413D]">
                    Est. Hours / Day (0–24)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="24"
                    step="0.5"
                    value={hours}
                    onChange={(e) => setHours(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#E0DDD5] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1F1D] focus:border-[#4A7C59] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3C413D]">
                    Est. Days / Month (0–31)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="31"
                    step="1"
                    value={days}
                    onChange={(e) => setDays(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#E0DDD5] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1F1D] focus:border-[#4A7C59] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-xs font-medium text-[#3C413D]">
                <input
                  type="checkbox"
                  checked={isEnabled}
                  onChange={(e) => setIsEnabled(e.target.checked)}
                  className="h-4 w-4 rounded border-[#D5D1C7] accent-[#4A7C59]"
                />
                Include in active monthly energy estimates (simulated switch)
              </label>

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
                  {editingAppliance ? 'Save Changes' : 'Add Appliance'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
