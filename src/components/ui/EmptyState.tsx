import React from 'react';

interface EmptyStateProps {
  icon: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="rounded-2xl bg-[#141416] border border-[#2A2A2E] px-6 py-14 text-center max-w-xl mx-auto">
      <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-[#1A1A1D] border border-[#2A2A2E] flex items-center justify-center text-[#C9A24B]">
        <span className="material-symbols-outlined text-3xl" aria-hidden="true">{icon}</span>
      </div>
      <h3 className="font-serif text-2xl font-semibold text-[#F5F2EA] mb-2">{title}</h3>
      <p className="text-sm text-[#9A978F] mb-6 leading-relaxed">{description}</p>
      {action}
    </div>
  );
}
