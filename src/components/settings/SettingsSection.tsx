import { useState, type FormEvent } from 'react';
import { AlertCircle, Check, Loader2, Sliders } from 'lucide-react';
import type { ProfileData } from '../../types/energy';
import { apiClient } from '../../services/apiClient';
import { DemoBadge } from '../common/DemoBadge';

interface SettingsSectionProps {
  profile: ProfileData | null;
  onProfileUpdated: () => Promise<void>;
}

export function SettingsSection({ profile, onProfileUpdated }: SettingsSectionProps) {
  const [displayName, setDisplayName] = useState(profile?.display_name ?? '');
  const [defaultRate, setDefaultRate] = useState(
    String(profile?.default_rate_per_unit ?? 7.8)
  );
  const [members, setMembers] = useState(String(profile?.household_members ?? 1));
  const [isSaving, setIsSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedNotice(false);

    const parsedRate = Number(defaultRate);
    const parsedMembers = Number(members);

    if (!displayName.trim()) {
      setError('Display name cannot be empty.');
      return;
    }
    if (Number.isNaN(parsedRate) || parsedRate < 0 || parsedRate > 100) {
      setError('Default tariff rate must be between ₹0 and ₹100.');
      return;
    }
    if (
      Number.isNaN(parsedMembers) ||
      !Number.isInteger(parsedMembers) ||
      parsedMembers < 1 ||
      parsedMembers > 30
    ) {
      setError('Household members must be between 1 and 30.');
      return;
    }

    setIsSaving(true);
    try {
      await apiClient.updateProfile({
        display_name: displayName.trim(),
        default_rate_per_unit: parsedRate,
        household_members: parsedMembers,
      });
      await onProfileUpdated();
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2600);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update settings.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section aria-label="Application settings" className="max-w-3xl space-y-5">
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="font-display text-xl font-semibold text-[#1C1F1D]">
            Household &amp; Tariff Settings
          </h2>
          <DemoBadge label="Saved to Database" compact />
        </div>
        <p className="mt-1 text-sm text-[#646A65]">
          Your configured tariff rate is used across appliance cost estimates and room summaries.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-3xl border border-[#E6E3DC] bg-white p-5 shadow-[0_2px_14px_rgba(28,31,29,0.03)] sm:p-6 space-y-5"
      >
        <div className="flex items-center gap-2.5 pb-3 border-b border-[#EFECE6]">
          <Sliders className="h-4 w-4 text-[#4A7C59]" />
          <h3 className="font-display text-base font-semibold text-[#1C1F1D]">
            Profile &amp; Tariff Configuration
          </h3>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-[#E7C2B9] bg-[#FDF2F0] p-3 text-xs text-[#A33D26]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-[#1C1F1D]">Display Name</p>
              <p className="text-xs text-[#6B716C]">Shown in your WattWise sidebar and header.</p>
            </div>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full sm:w-56 rounded-xl border border-[#E0DDD5] bg-[#FAF9F6] px-3 py-2 text-sm text-[#1C1F1D] focus:border-[#4A7C59] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-2 pt-3 border-t border-[#F2EFE9] sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-[#1C1F1D]">
                Default Electricity Rate (₹/kWh)
              </p>
              <p className="text-xs text-[#6B716C]">
                Used to estimate monthly appliance &amp; room electricity costs.
              </p>
            </div>
            <input
              type="number"
              step="0.1"
              min="0"
              value={defaultRate}
              onChange={(e) => setDefaultRate(e.target.value)}
              className="w-28 rounded-xl border border-[#E0DDD5] bg-[#FAF9F6] px-3 py-2 text-sm font-medium text-[#1C1F1D] focus:border-[#4A7C59] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-2 pt-3 border-t border-[#F2EFE9] sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-[#1C1F1D]">Household Members</p>
              <p className="text-xs text-[#6B716C]">Number of people in your household.</p>
            </div>
            <input
              type="number"
              min="1"
              max="30"
              value={members}
              onChange={(e) => setMembers(e.target.value)}
              className="w-28 rounded-xl border border-[#E0DDD5] bg-[#FAF9F6] px-3 py-2 text-sm font-medium text-[#1C1F1D] focus:border-[#4A7C59] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#EFECE6]">
          <p className="text-xs text-[#6B716C]">
            Calculations are estimates based on your inputs—not an official utility meter feed.
          </p>
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A7C59] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#3C6849] disabled:opacity-60"
          >
            {isSaving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : savedNotice ? (
              <Check className="h-3.5 w-3.5" />
            ) : null}
            {savedNotice ? 'Saved to Database' : 'Save Preferences'}
          </button>
        </div>
      </form>
    </section>
  );
}
