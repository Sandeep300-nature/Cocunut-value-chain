import React from 'react';

interface ProgressBarProps {
  value: number;
  label?: string;
  showValue?: boolean;
  size?: 'sm' | 'md';
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  label,
  showValue = false,
  size = 'sm',
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="w-full">
      {(label || showValue) && (
        <div className="flex items-center justify-between text-xs text-[#5B625D] mb-1">
          {label && <span>{label}</span>}
          {showValue && <span className="font-mono text-[#1A1D1B]">{clamped}%</span>}
        </div>
      )}
      <div
        className={`w-full bg-[#ECE9E0] rounded-full overflow-hidden ${
          size === 'sm' ? 'h-1.5' : 'h-2'
        }`}
      >
        <div
          className="h-full bg-[#1B4D3E] transition-all duration-200 rounded-full"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
};
