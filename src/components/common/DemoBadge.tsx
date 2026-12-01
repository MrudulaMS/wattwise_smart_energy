import { Info } from 'lucide-react';

interface DemoBadgeProps {
  label?: string;
  compact?: boolean;
}

export function DemoBadge({ label = 'Simulated Data', compact = false }: DemoBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-[#DCD8CE] bg-[#F3F1EB] text-[#5C635E] font-medium ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
      }`}
      title="Sample readings for UI demonstration — not connected to live IoT hardware"
    >
      <Info className="h-3 w-3 text-[#4A7C59]" />
      <span>{label}</span>
    </span>
  );
}
