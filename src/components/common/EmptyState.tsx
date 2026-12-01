import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#D8D4CA] bg-[#FAF9F6] px-6 py-12 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EBF2ED] text-[#4A7C59]">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-[#1C1F1D]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[#636964]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
