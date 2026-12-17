import React from 'react';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ icon, title, description, action }) => {
  return (
    <div className="border border-dashed border-[#D5D1C7] rounded-md bg-[#FAF9F6] px-6 py-8 text-center flex flex-col items-center">
      <div className="w-9 h-9 rounded-md bg-[#F3F1EB] border border-[#E2DFD7] flex items-center justify-center text-[#5B625D] mb-3">
        {icon}
      </div>
      <h3 className="text-[13px] font-semibold text-[#1A1D1B]">{title}</h3>
      <p className="text-xs text-[#5B625D] max-w-md mt-1 leading-relaxed">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
};
