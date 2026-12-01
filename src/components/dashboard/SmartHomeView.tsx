import { useState, type FormEvent } from 'react';
import {
  Home,
  Loader2,
  Pencil,
  Plus,
  Power,
  Sparkles,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import type { ApplianceData, RoomSummaryData, RoomType } from '../../types/energy';
import { ApplianceIcon } from '../common/ApplianceIcon';
import { DemoBadge } from '../common/DemoBadge';
import { EmptyState } from '../common/EmptyState';

interface SmartHomeViewProps {
  rooms: RoomSummaryData[];
  selectedRoomId: string | null;
  onSelectRoom: (roomId: string) => void;
  onToggleAppliance: (appliance: ApplianceData) => Promise<void>;
  onCreateRoom: (payload: { room_name: string; room_type: RoomType }) => Promise<void>;
  onUpdateRoom: (
    roomId: string,
    payload: { room_name: string; room_type: RoomType }
  ) => Promise<void>;
  onDeleteRoom: (roomId: string) => Promise<void>;
  onLoadStarterHome: () => Promise<void>;
  isLoadingRooms: boolean;
}

const ROOM_TYPES: RoomType[] = [
  'Living Room',
  'Kitchen',
  'Bedroom',
  'Dining Room',
  'Bathroom',
  'Other',
];

const ROOM_IMAGE_BY_TYPE: Record<RoomType, string> = {
  'Living Room': '/images/living-room.jpg',
  Kitchen: '/images/kitchen.jpg',
  Bedroom: '/images/bedroom.jpg',
  'Dining Room': '/images/dining-room.jpg',
  Bathroom: '/images/living-room.jpg',
  Other: '/images/living-room.jpg',
};

const HOTSPOT_SLOTS = [
  { x: 24, y: 22 },
  { x: 68, y: 42 },
  { x: 48, y: 18 },
  { x: 26, y: 56 },
  { x: 74, y: 66 },
  { x: 50, y: 58 },
];

export function SmartHomeView({
  rooms,
  selectedRoomId,
  onSelectRoom,
  onToggleAppliance,
  onCreateRoom,
  onUpdateRoom,
  onDeleteRoom,
  onLoadStarterHome,
  isLoadingRooms,
}: SmartHomeViewProps) {
  const [imageErrorMap, setImageErrorMap] = useState<Record<string, boolean>>({});
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [roomNameInput, setRoomNameInput] = useState('');
  const [roomTypeInput, setRoomTypeInput] = useState<RoomType>('Living Room');
  const [modalError, setModalError] = useState<string | null>(null);
  const [isSavingRoom, setIsSavingRoom] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);

  const activeRoom = rooms.find((r) => r.id === selectedRoomId) ?? rooms[0] ?? null;

  const openCreateModal = () => {
    setRoomNameInput('');
    setRoomTypeInput('Living Room');
    setModalError(null);
    setModalMode('create');
  };

  const openEditModal = (room: RoomSummaryData) => {
    setRoomNameInput(room.room_name);
    setRoomTypeInput(room.room_type);
    setModalError(null);
    setModalMode('edit');
  };

  const handleSaveRoom = async (e: FormEvent) => {
    e.preventDefault();
    if (!roomNameInput.trim()) {
      setModalError('Please enter a room name.');
      return;
    }
    setIsSavingRoom(true);
    setModalError(null);
    try {
      if (modalMode === 'edit' && activeRoom) {
        await onUpdateRoom(activeRoom.id, {
          room_name: roomNameInput.trim(),
          room_type: roomTypeInput,
        });
      } else {
        await onCreateRoom({
          room_name: roomNameInput.trim(),
          room_type: roomTypeInput,
        });
      }
      setModalMode(null);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Unable to save room.');
    } finally {
      setIsSavingRoom(false);
    }
  };

  const handleSeedHome = async () => {
    setIsSeeding(true);
    try {
      await onLoadStarterHome();
    } finally {
      setIsSeeding(false);
    }
  };

  if (isLoadingRooms) {
    return (
      <section className="rounded-3xl border border-[#E6E3DC] bg-white p-8 flex items-center justify-center min-h-[280px]">
        <div className="flex items-center gap-3 text-sm text-[#646A65]">
          <Loader2 className="h-5 w-5 animate-spin text-[#4A7C59]" />
          <span>Loading your rooms...</span>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Smart home interactive room visualization"
      className="rounded-3xl border border-[#E6E3DC] bg-white p-4 shadow-[0_4px_20px_rgba(28,31,29,0.04)] sm:p-6"
    >
      {/* Top Bar: Title + Room Navigation Tabs + Add Room */}
      <div className="flex flex-col gap-4 pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-display text-lg font-semibold text-[#1C1F1D] sm:text-xl">
              Smart Home Energy Map
            </h2>
            <DemoBadge label="Rated Estimates + Manual Readings" compact />
          </div>
          <p className="mt-1 text-sm text-[#646A65]">
            {activeRoom
              ? activeRoom.usage_summary
              : 'Create rooms and add appliances to visualize your home energy footprint.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {rooms.length > 0 && (
            <div
              className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-[#F3F1EB] p-1.5"
              role="tablist"
              aria-label="Room selection"
            >
              {rooms.map((room) => {
                const isSelected = room.id === activeRoom?.id;
                return (
                  <button
                    key={room.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => onSelectRoom(room.id)}
                    className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all sm:text-sm ${
                      isSelected
                        ? 'bg-white text-[#1C1F1D] shadow-xs ring-1 ring-[#E2DFD7]'
                        : 'text-[#626863] hover:text-[#1C1F1D]'
                    }`}
                  >
                    {room.room_name}
                  </button>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A7C59] px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-[#3C6849]"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Room
          </button>
        </div>
      </div>

      {!activeRoom ? (
        <EmptyState
          icon={<Home className="h-5 w-5" />}
          title="No rooms configured yet"
          description="Add your first room (e.g., Living Room, Kitchen, Bedroom) or load a starter home template with sample-rated appliances."
          action={
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A7C59] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#3C6849]"
              >
                <Plus className="h-4 w-4" />
                Create First Room
              </button>
              <button
                type="button"
                disabled={isSeeding}
                onClick={handleSeedHome}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCD8CE] bg-white px-4 py-2.5 text-xs font-semibold text-[#1C1F1D] transition hover:bg-[#F3F1EB] disabled:opacity-60"
              >
                {isSeeding ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4 text-[#4A7C59]" />
                )}
                Load Starter Home Template
              </button>
            </div>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Interior Visual Card with Floating Smart-Energy Hotspots */}
          <div className="relative overflow-hidden rounded-2xl border border-[#E6E3DC] bg-[#EFECE6] xl:col-span-8 min-h-[300px] sm:min-h-[390px]">
            {!imageErrorMap[activeRoom.id] ? (
              <img
                key={activeRoom.id}
                src={ROOM_IMAGE_BY_TYPE[activeRoom.room_type]}
                alt={`${activeRoom.room_name} smart home interior preview`}
                onError={() =>
                  setImageErrorMap((prev) => ({ ...prev, [activeRoom.id]: true }))
                }
                className="h-full w-full object-cover transition-opacity duration-500 min-h-[300px] sm:min-h-[390px] max-h-[460px]"
              />
            ) : (
              <div className="flex h-full min-h-[300px] sm:min-h-[390px] flex-col items-center justify-center bg-gradient-to-br from-[#F4F2EC] to-[#E6E3DA] p-8 text-center">
                <Zap className="h-10 w-10 text-[#4A7C59]/60" />
                <p className="mt-3 text-sm font-medium text-[#5B615C]">
                  {activeRoom.room_name}
                </p>
              </div>
            )}

            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1C1F1D]/55 via-transparent to-[#1C1F1D]/20" />

            {/* Top-Left Room Type Pill & Room Edit/Delete */}
            <div className="absolute left-3.5 top-3.5 right-3.5 flex flex-wrap items-center justify-between gap-2 sm:left-4 sm:right-4 sm:top-4">
              <div className="flex items-center gap-2.5 rounded-full border border-white/40 bg-white/85 px-3.5 py-1.5 text-xs font-medium text-[#1C1F1D] shadow-sm backdrop-blur-md">
                <span className="font-semibold">{activeRoom.room_name}</span>
                <span className="h-3 w-px bg-[#D5D1C8]" />
                <span className="text-[#4A7C59]">{activeRoom.room_type}</span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openEditModal(activeRoom)}
                  title="Edit room"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/40 bg-white/85 text-[#1C1F1D] shadow-sm backdrop-blur-md hover:bg-white"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void onDeleteRoom(activeRoom.id)}
                  title="Delete room"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/40 bg-white/85 text-[#A33D26] shadow-sm backdrop-blur-md hover:bg-white"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Floating Appliance Smart-Energy Labels */}
            {activeRoom.appliances.slice(0, HOTSPOT_SLOTS.length).map((device, idx) => {
              const slot = HOTSPOT_SLOTS[idx];
              return (
                <button
                  key={device.id}
                  type="button"
                  onClick={() => void onToggleAppliance(device)}
                  style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
                  title={`Click to simulate toggling ${device.appliance_name}`}
                  className={`group absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-2 rounded-2xl border px-2.5 py-1.5 text-left shadow-md backdrop-blur-md transition-all duration-200 hover:scale-105 sm:px-3 sm:py-2 ${
                    device.is_enabled
                      ? 'border-white/60 bg-white/90 text-[#1C1F1D]'
                      : 'border-white/30 bg-[#1C1F1D]/60 text-white/85'
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl transition-colors ${
                      device.is_enabled
                        ? 'bg-[#EBF2ED] text-[#4A7C59]'
                        : 'bg-white/15 text-white/75'
                    }`}
                  >
                    <ApplianceIcon category={device.appliance_type} className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-semibold leading-none sm:text-xs whitespace-nowrap">
                        {device.appliance_name}
                      </span>
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          device.is_enabled ? 'bg-[#4A7C59]' : 'bg-[#9CA19D]'
                        }`}
                      />
                    </div>
                    <p
                      className={`mt-0.5 text-[10px] font-medium leading-none whitespace-nowrap ${
                        device.is_enabled ? 'text-[#4A7C59]' : 'text-white/70'
                      }`}
                    >
                      {device.is_enabled
                        ? `${Math.round(device.rated_power_watts)} W`
                        : 'Disabled'}{' '}
                      • {device.estimated_monthly_kwh} kWh
                    </p>
                  </div>
                </button>
              );
            })}

            {/* Bottom Summary Bar Inside Visual */}
            <div className="absolute inset-x-3.5 bottom-3.5 flex flex-wrap items-center justify-between gap-2 sm:inset-x-4 sm:bottom-4">
              <div className="rounded-2xl border border-white/25 bg-[#1C1F1D]/65 px-3.5 py-2 text-white backdrop-blur-md">
                <p className="text-[11px] text-white/75">
                  {activeRoom.room_name} • Est. Monthly Usage
                </p>
                <p className="font-display text-base font-semibold sm:text-lg">
                  {activeRoom.estimated_monthly_kwh} kWh{' '}
                  <span className="text-xs font-normal text-white/75">
                    (Est. ₹{Math.round(activeRoom.estimated_monthly_cost_inr).toLocaleString('en-IN')})
                  </span>
                </p>
              </div>

              <div className="rounded-full border border-white/30 bg-white/85 px-3 py-1.5 text-[11px] font-medium text-[#1C1F1D] backdrop-blur-md">
                Tap any tag to toggle simulated usage
              </div>
            </div>
          </div>

          {/* Right Panel: Selected Room Appliances & Stats */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#E6E3DC] bg-[#FAF9F6] p-4 xl:col-span-4">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-[#E6E3DC]">
                <div>
                  <h3 className="font-display text-base font-semibold text-[#1C1F1D]">
                    {activeRoom.room_name} Devices
                  </h3>
                  <p className="text-xs text-[#646A65]">
                    {activeRoom.active_appliance_count} of {activeRoom.appliance_count} enabled •{' '}
                    {activeRoom.estimated_monthly_kwh} kWh/mo
                  </p>
                </div>
                <span className="rounded-xl bg-[#EBF2ED] px-2.5 py-1 text-xs font-semibold text-[#2E5439]">
                  ₹{Math.round(activeRoom.estimated_monthly_cost_inr).toLocaleString('en-IN')}
                </span>
              </div>

              <div className="mt-3 space-y-2.5 max-h-[280px] overflow-y-auto pr-1">
                {activeRoom.appliances.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-[#D8D4CA] bg-white p-4 text-center text-xs text-[#6B716C]">
                    No appliances in this room yet. Add one in the Appliance Tracker below.
                  </p>
                ) : (
                  activeRoom.appliances.map((device) => (
                    <div
                      key={device.id}
                      className={`flex items-center justify-between gap-3 rounded-xl border p-3 transition-all ${
                        device.is_enabled
                          ? 'border-[#DCE5DE] bg-white shadow-2xs'
                          : 'border-[#E9E6DF] bg-[#F4F2EC]/70 opacity-85'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                            device.is_enabled
                              ? 'bg-[#EBF2ED] text-[#4A7C59]'
                              : 'bg-[#E7E4DC] text-[#7A807B]'
                          }`}
                        >
                          <ApplianceIcon category={device.appliance_type} className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#1C1F1D]">
                            {device.appliance_name}
                          </p>
                          <p className="truncate text-xs text-[#6B716C]">
                            {Math.round(device.rated_power_watts)} W •{' '}
                            {device.estimated_hours_per_day}h/d •{' '}
                            {device.estimated_monthly_kwh} kWh
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={device.is_enabled}
                        aria-label={`Toggle ${device.appliance_name}`}
                        onClick={() => void onToggleAppliance(device)}
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                          device.is_enabled
                            ? 'border-[#4A7C59] bg-[#4A7C59] text-white hover:bg-[#3E6A4B]'
                            : 'border-[#D5D1C7] bg-white text-[#777D78] hover:bg-[#F3F1EB]'
                        }`}
                      >
                        <Power className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-[#E5E2DA] bg-white p-3">
              <p className="text-[11px] leading-relaxed text-[#646A65]">
                <strong className="font-semibold text-[#1C1F1D]">Simulated Controls:</strong>{' '}
                Switches toggle whether an appliance is included in your estimated monthly energy calculations—no physical IoT device is controlled.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Room Modal */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1F1D]/30 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-3xl border border-[#E6E3DC] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFECE6]">
              <h3 className="font-display text-lg font-semibold text-[#1C1F1D]">
                {modalMode === 'edit' ? 'Edit Room' : 'Add New Room'}
              </h3>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="rounded-lg p-1 text-[#6B716C] hover:bg-[#F3F1EB]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveRoom} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#3C413D]">
                  Room Name
                </label>
                <input
                  type="text"
                  value={roomNameInput}
                  onChange={(e) => setRoomNameInput(e.target.value)}
                  placeholder="e.g., Guest Bedroom"
                  className="mt-1.5 w-full rounded-xl border border-[#E0DDD5] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1F1D] focus:border-[#4A7C59] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3C413D]">
                  Room Type
                </label>
                <select
                  value={roomTypeInput}
                  onChange={(e) => setRoomTypeInput(e.target.value as RoomType)}
                  className="mt-1.5 w-full rounded-xl border border-[#E0DDD5] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1F1D] focus:border-[#4A7C59] focus:bg-white focus:outline-none"
                >
                  {ROOM_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              {modalError && <p className="text-xs text-[#A33D26]">{modalError}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="rounded-xl border border-[#DCD8CE] px-4 py-2 text-xs font-semibold text-[#4D534E] hover:bg-[#FAF9F6]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingRoom}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A7C59] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3C6849] disabled:opacity-60"
                >
                  {isSavingRoom && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {modalMode === 'edit' ? 'Save Changes' : 'Create Room'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
